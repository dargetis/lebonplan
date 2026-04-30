import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../providers/auth_provider.dart';
import '../providers/kyc_provider.dart';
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
import '../../features/agency/screens/edit_agency_screen.dart';
import '../../features/agency/screens/agency_transporters_screen.dart';
import '../../features/agency/screens/agency_relay_points_screen.dart';
import '../../features/invitation/screens/invitation_screen.dart';
import '../../features/profile/screens/profile_screen.dart';
import '../../features/auth/screens/role_selection_screen.dart';
import '../../features/relay_point/screens/become_relay_point_screen.dart';
import '../../features/transporter/screens/become_transporter_screen.dart';
import '../../features/onboarding/screens/onboarding_screen.dart';
import '../../features/kyc/screens/kyc_setup_screen.dart';
import '../../features/agency/screens/agency_deliveries_screen.dart';
import '../../features/agency/screens/agency_transport_tasks_screen.dart';
import '../../features/transporter/screens/my_packages_screen.dart';
import '../../features/transporter/screens/transport_marketplace_screen.dart';
import '../../features/relay_point/screens/relay_point_detail_screen.dart';
import '../../features/agency_invitation/screens/agency_invitation_code_screen.dart';
import '../../features/agency_invitation/screens/join_agency_screen.dart';
import '../../features/agency_invitation/screens/my_agency_requests_screen.dart';
import '../../features/agency_invitation/screens/agency_attachment_inbox_screen.dart';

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
  static const editAgency = '/my-agency/edit';
  static const agencyTransporters = '/my-agency/transporters';
  static const agencyRelayPoints = '/my-agency/relay-points';
  static const invitation = '/invitation';
  static const profile = '/profile';
  static const becomeRelayPoint = '/become-relay-point';
  static const becomeTransporter = '/become-transporter';
  static const roleSelection = '/role-selection';
  static const onboarding = '/onboarding';
  static const kycSetup = '/kyc-setup';
  static const agencyInvitationCode = '/agency-invitation-code';
  static const agencyAttachmentInbox = '/agency-inbox';
  static const joinAgency = '/join-agency';
  static const myAgencyRequests = '/my-agency-requests';
  // Sprint 4
  static const agencyDeliveries = '/my-agency/deliveries';
  static const agencyTransportTasks = '/my-agency/transport-tasks';
  static const transporterMarketplace = '/marketplace';
  static const transporterMyPackages = '/my-packages';
  static const relayPointDetail = '/relay-point-detail';
}

class AuthNotifierListenable extends ChangeNotifier {
  AuthNotifierListenable(this._ref) {
    _ref.listen<AuthState>(authProvider, (_, _) => notifyListeners());
    _ref.listen<bool>(kycSetupSkippedProvider, (_, _) => notifyListeners());
    _ref.listen<bool>(needsKycSetupProvider, (_, _) => notifyListeners());
  }

  final Ref _ref;

  AuthState get authState => _ref.read(authProvider);
  bool get needsKycSetup => _ref.read(needsKycSetupProvider);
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

      // KYC hard gate : after profile creation, force the user through the
      // KYC setup screen at least once. They can opt out via the explicit
      // "Plus tard" dialog which flips kycSetupSkippedProvider.
      if (isAuth &&
          !needsRole &&
          !needsOnboarding &&
          authListenable.needsKycSetup &&
          currentPath != AppRoutes.kycSetup) {
        return AppRoutes.kycSetup;
      }

      return null;
    },
    routes: [
      GoRoute(path: AppRoutes.splash, builder: (_, _) => const SplashScreen()),
      GoRoute(path: AppRoutes.login, builder: (_, _) => const LoginScreen()),
      GoRoute(path: AppRoutes.register, builder: (_, _) => const RegisterScreen()),
      GoRoute(
        path: AppRoutes.verifyEmail,
        builder: (_, state) => VerifyEmailScreen(email: state.uri.queryParameters['email'] ?? ''),
      ),
      GoRoute(path: AppRoutes.forgotPassword, builder: (_, _) => const ForgotPasswordScreen()),
      GoRoute(
        path: AppRoutes.invitation,
        builder: (_, state) => InvitationScreen(
          type: state.uri.queryParameters['type'],
          agencyName: state.uri.queryParameters['agencyName'],
          prefilledEmail: state.uri.queryParameters['email'],
        ),
      ),
      GoRoute(path: AppRoutes.home, builder: (_, _) => const HomeScreen()),
      GoRoute(path: AppRoutes.scan, builder: (_, _) => const ScanScreen()),
      GoRoute(path: AppRoutes.myDeliveries, builder: (_, _) => const MyDeliveriesScreen()),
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
      GoRoute(path: AppRoutes.myRelayPoint, builder: (_, _) => const MyRelayPointScreen()),
      GoRoute(
        path: AppRoutes.editRelayPoint,
        builder: (_, state) {
          final relayPoint = state.extra as RelayPoint;
          return EditRelayPointScreen(relayPoint: relayPoint);
        },
      ),
      GoRoute(path: AppRoutes.searchRelayPoints, builder: (_, _) => const SearchRelayPointsScreen()),
      GoRoute(
        path: AppRoutes.tracking,
        builder: (_, state) => TrackingScreen(initialCode: state.uri.queryParameters['code']),
      ),
      GoRoute(path: AppRoutes.myAgency, builder: (_, _) => const MyAgencyScreen()),
      GoRoute(
        path: AppRoutes.editAgency,
        builder: (_, state) {
          final agency = state.extra as Agency;
          return EditAgencyScreen(agency: agency);
        },
      ),
      GoRoute(path: AppRoutes.agencyTransporters, builder: (_, _) => const AgencyTransportersScreen()),
      GoRoute(path: AppRoutes.agencyRelayPoints, builder: (_, _) => const AgencyRelayPointsScreen()),
      GoRoute(path: AppRoutes.profile, builder: (_, _) => const ProfileScreen()),
      GoRoute(path: AppRoutes.roleSelection, builder: (_, _) => const RoleSelectionScreen()),
      GoRoute(path: AppRoutes.onboarding, builder: (_, _) => const OnboardingScreen()),
      GoRoute(path: AppRoutes.becomeRelayPoint, builder: (_, _) => const BecomeRelayPointScreen()),
      GoRoute(path: AppRoutes.becomeTransporter, builder: (_, _) => const BecomeTransporterScreen()),
      GoRoute(
        path: AppRoutes.kycSetup,
        builder: (_, state) {
          final extra = state.extra;
          final fromBanner = extra is Map && extra['fromBanner'] == true;
          return KycSetupScreen(fromBanner: fromBanner);
        },
      ),
      GoRoute(
        path: AppRoutes.agencyInvitationCode,
        builder: (_, _) => const AgencyInvitationCodeScreen(),
      ),
      GoRoute(
        path: AppRoutes.agencyAttachmentInbox,
        builder: (_, _) => const AgencyAttachmentInboxScreen(),
      ),
      GoRoute(
        path: AppRoutes.joinAgency,
        builder: (_, _) => const JoinAgencyScreen(),
      ),
      GoRoute(
        path: AppRoutes.myAgencyRequests,
        builder: (_, _) => const MyAgencyRequestsScreen(),
      ),
      // Sprint 4
      GoRoute(
        path: AppRoutes.agencyDeliveries,
        builder: (_, _) => const AgencyDeliveriesScreen(),
      ),
      GoRoute(
        path: AppRoutes.agencyTransportTasks,
        builder: (_, _) => const AgencyTransportTasksScreen(),
      ),
      GoRoute(
        path: AppRoutes.transporterMarketplace,
        builder: (_, _) => const TransportMarketplaceScreen(),
      ),
      GoRoute(
        path: AppRoutes.transporterMyPackages,
        builder: (_, _) => const MyPackagesScreen(),
      ),
      GoRoute(
        path: AppRoutes.relayPointDetail,
        builder: (_, state) {
          final extra = state.extra;
          final id = (extra is Map && extra['id'] is String)
              ? extra['id'] as String
              : '';
          return RelayPointDetailScreen(relayPointId: id);
        },
      ),
    ],
    errorBuilder: (_, state) => Scaffold(
      body: Center(child: Text('Page non trouvée: ${state.uri.path}')),
    ),
  );
});
