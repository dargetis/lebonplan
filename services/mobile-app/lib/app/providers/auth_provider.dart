import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../api/dio_client.dart';
import '../models/auth.dart';
import '../repositories/auth_repository.dart';
import '../repositories/logistics_repository.dart';

/// Auth state representing the current authentication status
class AuthState {
  const AuthState({
    this.isLoading = false,
    this.isAuthenticated = false,
    this.user,
    this.error,
    this.activeRole,
    this.needsRoleSelection = false,
    this.needsOnboarding = false,
  });

  final bool isLoading;
  final bool isAuthenticated;
  final LoginUser? user;
  final String? error;
  final String? activeRole;
  final bool needsRoleSelection;
  final bool needsOnboarding;

  List<String> get mobileRoles {
    final all = user?.roles ?? [];
    const relevant = {
      'transporter',
      'relay_point_representative',
      'agency_owner',
      'admin',
    };
    return all.where((r) => relevant.contains(r)).toList();
  }

  bool get hasMultipleMobileRoles => mobileRoles.length > 1;

  /// Rôles qui nécessitent un profil dédié
  static const rolesRequiringProfile = {
    'transporter',
    'relay_point_representative',
  };

  AuthState copyWith({
    bool? isLoading,
    bool? isAuthenticated,
    LoginUser? user,
    String? error,
    String? activeRole,
    bool? needsRoleSelection,
    bool? needsOnboarding,
  }) {
    return AuthState(
      isLoading: isLoading ?? this.isLoading,
      isAuthenticated: isAuthenticated ?? this.isAuthenticated,
      user: user ?? this.user,
      error: error,
      activeRole: activeRole ?? this.activeRole,
      needsRoleSelection: needsRoleSelection ?? this.needsRoleSelection,
      needsOnboarding: needsOnboarding ?? this.needsOnboarding,
    );
  }
}

/// Auth notifier to manage authentication state
class AuthNotifier extends StateNotifier<AuthState> {
  AuthNotifier(this._authRepository, this._logisticsRepository)
      : super(const AuthState()) {
    _checkAuthStatus();
  }

  final AuthRepository _authRepository;
  final LogisticsRepository _logisticsRepository;

  Future<void> _checkAuthStatus() async {
    state = state.copyWith(isLoading: true);
    try {
      final isLoggedIn = await _authRepository.isLoggedIn();
      if (isLoggedIn) {
        try {
          final profile = await _authRepository.getProfile();
          final user = LoginUser(
            id: profile.id,
            email: profile.email,
            roles: profile.roles.map((r) => r.roleName).toList(),
          );
          final tempState = AuthState(user: user, isAuthenticated: true);

          if (tempState.hasMultipleMobileRoles) {
            state = state.copyWith(
              isLoading: false,
              isAuthenticated: true,
              user: user,
              needsRoleSelection: true,
            );
          } else {
            final autoRole = tempState.mobileRoles.isNotEmpty
                ? tempState.mobileRoles.first
                : user.roles.firstOrNull;
            state = state.copyWith(
              isAuthenticated: true,
              user: user,
              activeRole: autoRole,
              needsRoleSelection: false,
            );

            if (autoRole != null &&
                AuthState.rolesRequiringProfile.contains(autoRole)) {
              final hasProfile = await _checkProfileExists(autoRole);
              state = state.copyWith(
                isLoading: false,
                needsOnboarding: !hasProfile,
              );
            } else {
              state = state.copyWith(isLoading: false);
            }
          }
        } catch (_) {
          state = state.copyWith(
            isLoading: false,
            isAuthenticated: true,
          );
        }
      } else {
        state = state.copyWith(
          isLoading: false,
          isAuthenticated: false,
        );
      }
    } catch (e) {
      state = state.copyWith(isLoading: false, isAuthenticated: false);
    }
  }

  Future<void> login(String email, String password) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final loginData = await _authRepository.login(
        LoginRequest(email: email, password: password),
      );

      final tempState = AuthState(
        user: loginData.user,
        isAuthenticated: true,
      );

      if (tempState.hasMultipleMobileRoles) {
        state = state.copyWith(
          isLoading: false,
          isAuthenticated: true,
          user: loginData.user,
          needsRoleSelection: true,
        );
      } else {
        final autoRole = tempState.mobileRoles.isNotEmpty
            ? tempState.mobileRoles.first
            : loginData.user.roles.firstOrNull;
        state = state.copyWith(
          isAuthenticated: true,
          user: loginData.user,
          activeRole: autoRole,
          needsRoleSelection: false,
        );

        if (autoRole != null &&
            AuthState.rolesRequiringProfile.contains(autoRole)) {
          final hasProfile = await _checkProfileExists(autoRole);
          state = state.copyWith(
            isLoading: false,
            needsOnboarding: !hasProfile,
          );
        } else {
          state = state.copyWith(isLoading: false);
        }
      }
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        isAuthenticated: false,
        error: _extractErrorMessage(e),
      );
    }
  }

  Future<void> selectRole(String role) async {
    state = state.copyWith(
      isLoading: true,
      activeRole: role,
      needsRoleSelection: false,
    );

    if (AuthState.rolesRequiringProfile.contains(role)) {
      final hasProfile = await _checkProfileExists(role);
      state = state.copyWith(
        isLoading: false,
        needsOnboarding: !hasProfile,
      );
    } else {
      state = state.copyWith(isLoading: false, needsOnboarding: false);
    }
  }

  void completeOnboarding() {
    state = state.copyWith(needsOnboarding: false);
  }

  void requestRoleSelection() {
    state = AuthState(
      isAuthenticated: state.isAuthenticated,
      user: state.user,
      needsRoleSelection: true,
      needsOnboarding: false,
    );
  }

  Future<bool> _checkProfileExists(String role) async {
    final userId = state.user?.id;
    if (userId == null) return false;

    final userIdStr = userId.toString();
    try {
      if (role == 'transporter') {
        final list =
            await _logisticsRepository.getTransportersByRepresentant(userIdStr);
        return list.isNotEmpty;
      } else if (role == 'relay_point_representative') {
        final list =
            await _logisticsRepository.getRelayPointsByRepresentant(userIdStr);
        return list.isNotEmpty;
      }
    } catch (_) {
      return false;
    }
    return true;
  }

  Future<void> register(String email, String password) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      await _authRepository.register(
        RegisterRequest(email: email, password: password),
      );
      state = state.copyWith(isLoading: false);
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: _extractErrorMessage(e),
      );
      rethrow;
    }
  }

  Future<void> verifyAccount(String email, String code) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      await _authRepository.verifyAccount(
        VerifyAccountRequest(email: email, code: code),
      );
      state = state.copyWith(isLoading: false);
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: _extractErrorMessage(e),
      );
      rethrow;
    }
  }

  Future<void> resendCode(String email) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      await _authRepository.resendCode(ResendCodeRequest(email: email));
      state = state.copyWith(isLoading: false);
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: _extractErrorMessage(e),
      );
      rethrow;
    }
  }

  Future<void> sendForgetPasswordEmail(String email) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      await _authRepository.sendForgetPasswordEmail(
        ForgetPasswordEmailRequest(email: email),
      );
      state = state.copyWith(isLoading: false);
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: _extractErrorMessage(e),
      );
      rethrow;
    }
  }

  Future<String> verifyResetCode(String email, String code) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final data = await _authRepository.verifyResetCode(
        VerifyResetCodeRequest(email: email, code: code),
      );
      state = state.copyWith(isLoading: false);
      return data.token;
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: _extractErrorMessage(e),
      );
      rethrow;
    }
  }

  Future<void> resetPassword(String newPassword, String resetToken) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      await _authRepository.resetPassword(
        ResetPasswordRequest(newPassword: newPassword),
        resetToken,
      );
      state = state.copyWith(isLoading: false);
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: _extractErrorMessage(e),
      );
      rethrow;
    }
  }

  Future<void> logout() async {
    await _authRepository.logout();
    state = const AuthState(isAuthenticated: false);
  }

  void clearError() {
    state = state.copyWith(error: null);
  }

  String _extractErrorMessage(dynamic error) {
    // Check if it's a DioException with our ApiException
    if (error is DioException) {
      if (error.error is ApiException) {
        return (error.error as ApiException).message;
      }
      if (error.message != null && error.message!.isNotEmpty) {
        return error.message!;
      }
    }
    
    // Check if it's our ApiException directly
    if (error is ApiException) {
      return error.message;
    }
    
    // Fallback: try to extract from string
    if (error is Exception) {
      final message = error.toString();
      if (message.contains('message')) {
        final regex = RegExp(r'"message"\s*:\s*"([^"]+)"');
        final match = regex.firstMatch(message);
        if (match != null) {
          return match.group(1) ?? 'Une erreur est survenue';
        }
      }
    }
    
    return 'Une erreur est survenue';
  }
}

/// Provider for auth state
final authProvider = StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  return AuthNotifier(
    ref.watch(authRepositoryProvider),
    ref.watch(logisticsRepositoryProvider),
  );
});

/// Simple provider to check if user is authenticated
final isAuthenticatedProvider = Provider<bool>((ref) {
  return ref.watch(authProvider).isAuthenticated;
});

