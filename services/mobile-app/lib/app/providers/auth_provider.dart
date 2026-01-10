import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../api/dio_client.dart';
import '../models/auth.dart';
import '../repositories/auth_repository.dart';

/// Auth state representing the current authentication status
class AuthState {
  const AuthState({
    this.isLoading = false,
    this.isAuthenticated = false,
    this.user,
    this.error,
  });

  final bool isLoading;
  final bool isAuthenticated;
  final LoginUser? user;
  final String? error;

  AuthState copyWith({
    bool? isLoading,
    bool? isAuthenticated,
    LoginUser? user,
    String? error,
  }) {
    return AuthState(
      isLoading: isLoading ?? this.isLoading,
      isAuthenticated: isAuthenticated ?? this.isAuthenticated,
      user: user ?? this.user,
      error: error,
    );
  }
}

/// Auth notifier to manage authentication state
class AuthNotifier extends StateNotifier<AuthState> {
  AuthNotifier(this._authRepository) : super(const AuthState()) {
    _checkAuthStatus();
  }

  final AuthRepository _authRepository;

  Future<void> _checkAuthStatus() async {
    state = state.copyWith(isLoading: true);
    try {
      final isLoggedIn = await _authRepository.isLoggedIn();
      if (isLoggedIn) {
        // Try to fetch user profile to get roles
        try {
          final profile = await _authRepository.getProfile();
          state = state.copyWith(
            isLoading: false,
            isAuthenticated: true,
            user: LoginUser(
              id: profile.id,
              email: profile.email,
              roles: profile.roles.map((r) => r.roleName).toList(),
            ),
          );
        } catch (_) {
          // Profile fetch failed, but we're still logged in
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
      // Connexion réussie - redirection vers home
      state = state.copyWith(
        isLoading: false,
        isAuthenticated: true,
        user: loginData.user,
      );
    } catch (e) {
      // Échec - rester sur login et afficher l'erreur
      state = state.copyWith(
        isLoading: false,
        isAuthenticated: false,
        error: _extractErrorMessage(e),
      );
    }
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
  return AuthNotifier(ref.watch(authRepositoryProvider));
});

/// Simple provider to check if user is authenticated
final isAuthenticatedProvider = Provider<bool>((ref) {
  return ref.watch(authProvider).isAuthenticated;
});

