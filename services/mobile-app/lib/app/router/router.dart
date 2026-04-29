import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../providers/auth_provider.dart';
import '../models/models.dart';
import '../../features/splash/screens/splash_screen.dart';
import '../../features/auth/screens/login_screen.dart';
import '../../features/auth/screens/register_screen.dart';
import '../../features/auth/screens/verify_email_screen.dart';
import '../../features/auth/screens/forgot_password_screen.dart';
import '../../features/home/screens/home_screen.dart';
import '../../features/scan/screens/scan_screen.dart';
import '../../features/transporter/screens/my_deliveries_screen.dart';
import '../../features/transporter/screens/edit_transporter_screen.dart';
import '../../features/transporter/screens/delivery_route_screen.dart';
import '../../features/relay_point/screens/my_relay_point_screen.dart';
import '../../features/relay_point/screens/edit_relay_point_screen.dart';
import '../../features/relay_point/screens/search_relay_points_screen.dart';
import '../../features/tracking/screens/tracking_screen.dart';
import '../../features/agency/screens/my_agency_screen.dart';
import '../../features/agency/screens/agency_transporters_screen.dart';
import '../../features/agency/screens/agency_relay_points_screen.dart';
import '../../features/invitation/screens/invitation_screen.dart';
import '../../features/profile/screens/profile_screen.dart';
import '../../features/auth/screens/role_selection_screen.dart';
import '../../features/relay_point/screens/become_relay_point_screen.dart';
import '../../features/transporter/screens/become_transporter_screen.dart';
import '../../features/onboarding/screens/onboarding_screen.dart';

class AppRoutes {
  static const splash = '/splash';
  static const login = '/login';
  static const register = '/register';
  static const verifyEmail = '/verify-email';
  static const forgotPassword = '/forgot-password';
  static const home = '/';
  static const scan = '/scan';
  static const myDeliveries = '/my-deliveries';
  static const editTransporter = '/edit-transporter';
  static const deliveryRoute = '/delivery-route';
  static const myRelayPoint = '/my-relay-point';
  static const editRelayPoint = '/edit-relay-point';
  static const searchRelayPoints = '/search-relay-points';
  static const tracking = '/tracking';
  static const myAgency = '/my-agency';
  static const agencyTransporters = '/my-agency/transporters';
  static const agencyRelayPoints = '/my-agency/relay-points';
  static const invitation = '/invitation';
  static const profile = '/profile';
  static const becomeRelayPoint = '/become-relay-point';
  static const becomeTransporter = '/become-transporter';
  static const roleSelection = '/role-selection';
  static const onboarding = '/onboarding';
}

class AuthNotifierListenable extends ChangeNotifier {
  AuthNotifierListenable(this._ref) {
    _ref.listen<AuthState>(authProvider, (_, state) {
      notifyListeners();
    });
  }

  final Ref _ref;

  AuthState get authState => _ref.read(authProvider);
}

final authListenableProvider = Provider<AuthNotifierListenable>((ref) {
  return AuthNotifierListenable(ref);
});

final routerProvider = Provider<GoRouter>((ref) {
  final authListenable = ref.watch(authListenableProvider);

  return GoRouter(
    initialLocation: AppRoutes.splash,
    debugLogDiagnostics: true,
    refreshListenable: authListenable,
    redirect: (context, state) {
      final authState = authListenable.authState;
      final isAuth = authState.isAuthenticated;
      final isLoading = authState.isLoading;
      final needsRole = authState.needsRoleSelection;
      final needsOnboarding = authState.needsOnboarding;
      final currentPath = state.uri.path;

      if (isLoading) return null;
      if (currentPath == AppRoutes.splash) return null;

      final isAuthRoute = currentPath == AppRoutes.login ||
          currentPath == AppRoutes.register ||
          currentPath == AppRoutes.verifyEmail ||
          currentPath == AppRoutes.forgotPassword ||
          currentPath.startsWith(AppRoutes.invitation);

      if (!isAuth && !isAuthRoute) return AppRoutes.login;

      if (isAuth && needsRole && currentPath != AppRoutes.roleSelection) {
        return AppRoutes.roleSelection;
      }

      if (isAuth && !needsRole && currentPath == AppRoutes.roleSelection) {
        return needsOnboarding ? AppRoutes.onboarding : AppRoutes.home;
      }

      if (isAuth && !needsRole && needsOnboarding) {
        const allowed = {
          AppRoutes.onboarding,
          AppRoutes.becomeTransporter,
          AppRoutes.becomeRelayPoint,
        };
        if (!allowed.contains(currentPath)) return AppRoutes.onboarding;
      }

      if (isAuth && !needsRole && !needsOnboarding && currentPath == AppRoutes.onboarding) {
        return AppRoutes.home;
      }

      if (isAuth && !needsRole && !needsOnboarding &&
          (currentPath == AppRoutes.login || currentPath == AppRoutes.register)) {
        return AppRoutes.home;
      }

      return null;
    },
    routes: [
      GoRoute(path: AppRoutes.splash, builder: (_, __) => const SplashScreen()),
      GoRoute(path: AppRoutes.login, builder: (_, __) => const LoginScreen()),
      GoRoute(path: AppRoutes.register, builder: (_, __) => const RegisterScreen()),
      GoRoute(
        path: AppRoutes.verifyEmail,
        builder: (_, state) => VerifyEmailScreen(email: state.uri.queryParameters['email'] ?? ''),
      ),
      GoRoute(path: AppRoutes.forgotPassword, builder: (_, __) => const ForgotPasswordScreen()),
      GoRoute(
        path: AppRoutes.invitation,
        builder: (_, state) => InvitationScreen(
          type: state.uri.queryParameters['type'],
          agencyName: state.uri.queryParameters['agencyName'],
          prefilledEmail: state.uri.queryParameters['email'],
        ),
      ),
      GoRoute(path: AppRoutes.home, builder: (_, __) => const HomeScreen()),
      GoRoute(path: AppRoutes.scan, builder: (_, __) => const ScanScreen()),
      GoRoute(path: AppRoutes.myDeliveries, builder: (_, __) => const MyDeliveriesScreen()),
      GoRoute(
        path: AppRoutes.editTransporter,
        builder: (_, state) {
          final transporter = state.extra as Transporter;
          return EditTransporterScreen(transporter: transporter);
        },
      ),
      GoRoute(
        path: AppRoutes.deliveryRoute,
        builder: (_, state) {
          final deliveryId = state.uri.queryParameters['id'] ?? '';
          return DeliveryRouteScreen(deliveryId: deliveryId);
        },
      ),
      GoRoute(path: AppRoutes.myRelayPoint, builder: (_, __) => const MyRelayPointScreen()),
      GoRoute(
        path: AppRoutes.editRelayPoint,
        builder: (_, state) {
          final relayPoint = state.extra as RelayPoint;
          return EditRelayPointScreen(relayPoint: relayPoint);
        },
      ),
      GoRoute(path: AppRoutes.searchRelayPoints, builder: (_, __) => const SearchRelayPointsScreen()),
      GoRoute(
        path: AppRoutes.tracking,
        builder: (_, state) => TrackingScreen(initialCode: state.uri.queryParameters['code']),
      ),
      GoRoute(path: AppRoutes.myAgency, builder: (_, __) => const MyAgencyScreen()),
      GoRoute(path: AppRoutes.agencyTransporters, builder: (_, __) => const AgencyTransportersScreen()),
      GoRoute(path: AppRoutes.agencyRelayPoints, builder: (_, __) => const AgencyRelayPointsScreen()),
      GoRoute(path: AppRoutes.profile, builder: (_, __) => const ProfileScreen()),
      GoRoute(path: AppRoutes.roleSelection, builder: (_, __) => const RoleSelectionScreen()),
      GoRoute(path: AppRoutes.onboarding, builder: (_, __) => const OnboardingScreen()),
      GoRoute(path: AppRoutes.becomeRelayPoint, builder: (_, __) => const BecomeRelayPointScreen()),
      GoRoute(path: AppRoutes.becomeTransporter, builder: (_, __) => const BecomeTransporterScreen()),
    ],
    errorBuilder: (_, state) => Scaffold(
      body: Center(child: Text('Page non trouvée: ${state.uri.path}')),
    ),
  );
});
