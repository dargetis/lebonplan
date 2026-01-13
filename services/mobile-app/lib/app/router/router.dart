import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../providers/auth_provider.dart';
import '../../features/splash/screens/splash_screen.dart';
import '../../features/auth/screens/login_screen.dart';
import '../../features/auth/screens/register_screen.dart';
import '../../features/auth/screens/verify_email_screen.dart';
import '../../features/auth/screens/forgot_password_screen.dart';
import '../../features/home/screens/home_screen.dart';
import '../../features/scan/screens/scan_screen.dart';
import '../../features/transporter/screens/my_deliveries_screen.dart';
import '../../features/relay_point/screens/my_relay_point_screen.dart';
import '../../features/tracking/screens/tracking_screen.dart';
import '../../features/agency/screens/my_agency_screen.dart';
import '../../features/agency/screens/agency_transporters_screen.dart';
import '../../features/agency/screens/agency_relay_points_screen.dart';
import '../../features/invitation/screens/invitation_screen.dart';
import '../../features/profile/screens/profile_screen.dart';

/// Route names for easy navigation
class AppRoutes {
  static const splash = '/splash';
  static const login = '/login';
  static const register = '/register';
  static const verifyEmail = '/verify-email';
  static const forgotPassword = '/forgot-password';
  static const home = '/';
  static const scan = '/scan';
  static const myDeliveries = '/my-deliveries';
  static const myRelayPoint = '/my-relay-point';
  static const tracking = '/tracking';
  static const myAgency = '/my-agency';
  static const agencyTransporters = '/my-agency/transporters';
  static const agencyRelayPoints = '/my-agency/relay-points';
  static const invitation = '/invitation';
  static const profile = '/profile';
}

/// Listenable that notifies when auth state changes
class AuthNotifierListenable extends ChangeNotifier {
  AuthNotifierListenable(this._ref) {
    _ref.listen<AuthState>(authProvider, (_, state) {
      notifyListeners();
    });
  }

  final Ref _ref;

  AuthState get authState => _ref.read(authProvider);
}

/// Provider for the auth listenable
final authListenableProvider = Provider<AuthNotifierListenable>((ref) {
  return AuthNotifierListenable(ref);
});

/// Provider for GoRouter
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
      final currentPath = state.uri.path;

      // Don't redirect while loading initial auth check
      if (isLoading) return null;

      // Don't redirect from splash screen (it handles its own navigation)
      if (currentPath == AppRoutes.splash) return null;

      // Auth routes (accessible without auth)
      final isAuthRoute = currentPath == AppRoutes.login ||
          currentPath == AppRoutes.register ||
          currentPath == AppRoutes.verifyEmail ||
          currentPath == AppRoutes.forgotPassword ||
          currentPath.startsWith(AppRoutes.invitation);

      // If not authenticated and not on auth route, redirect to login
      if (!isAuth && !isAuthRoute) {
        return AppRoutes.login;
      }

      // If authenticated and on login/register, redirect to home
      if (isAuth && (currentPath == AppRoutes.login || currentPath == AppRoutes.register)) {
        return AppRoutes.home;
      }

      return null;
    },
    routes: [
      // Splash screen
      GoRoute(
        path: AppRoutes.splash,
        builder: (context, state) => const SplashScreen(),
      ),
      // Auth routes
      GoRoute(
        path: AppRoutes.login,
        builder: (context, state) => const LoginScreen(),
      ),
      GoRoute(
        path: AppRoutes.register,
        builder: (context, state) => const RegisterScreen(),
      ),
      GoRoute(
        path: AppRoutes.verifyEmail,
        builder: (context, state) {
          final email = state.uri.queryParameters['email'] ?? '';
          return VerifyEmailScreen(email: email);
        },
      ),
      GoRoute(
        path: AppRoutes.forgotPassword,
        builder: (context, state) => const ForgotPasswordScreen(),
      ),
      // Invitation (accessible without auth for deep link)
      GoRoute(
        path: AppRoutes.invitation,
        builder: (context, state) {
          final type = state.uri.queryParameters['type'];
          final agencyName = state.uri.queryParameters['agencyName'];
          final email = state.uri.queryParameters['email'];
          return InvitationScreen(
            type: type,
            agencyName: agencyName,
            prefilledEmail: email,
          );
        },
      ),
      // Main app routes
      GoRoute(
        path: AppRoutes.home,
        builder: (context, state) => const HomeScreen(),
      ),
      GoRoute(
        path: AppRoutes.scan,
        builder: (context, state) => const ScanScreen(),
      ),
      GoRoute(
        path: AppRoutes.myDeliveries,
        builder: (context, state) => const MyDeliveriesScreen(),
      ),
      GoRoute(
        path: AppRoutes.myRelayPoint,
        builder: (context, state) => const MyRelayPointScreen(),
      ),
      GoRoute(
        path: AppRoutes.tracking,
        builder: (context, state) {
          final code = state.uri.queryParameters['code'];
          return TrackingScreen(initialCode: code);
        },
      ),
      GoRoute(
        path: AppRoutes.myAgency,
        builder: (context, state) => const MyAgencyScreen(),
      ),
      GoRoute(
        path: AppRoutes.agencyTransporters,
        builder: (context, state) => const AgencyTransportersScreen(),
      ),
      GoRoute(
        path: AppRoutes.agencyRelayPoints,
        builder: (context, state) => const AgencyRelayPointsScreen(),
      ),
      GoRoute(
        path: AppRoutes.profile,
        builder: (context, state) => const ProfileScreen(),
      ),
    ],
    errorBuilder: (context, state) => Scaffold(
      body: Center(
        child: Text('Page non trouvée: ${state.uri.path}'),
      ),
    ),
  );
});
