import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../api/dio_client.dart';
import '../models/auth.dart';
import '../models/user.dart';
import '../storage/secure_storage.dart';

class AuthRepository {
  AuthRepository({
    required Dio dio,
    required SecureStorage secureStorage,
  })  : _dio = dio,
        _secureStorage = secureStorage;

  final Dio _dio;
  final SecureStorage _secureStorage;

  /// Login with email and password
  Future<LoginData> login(LoginRequest request) async {
    final response = await _dio.post('/auth/login', data: request.toJson());
    final apiResponse = response.data as Map<String, dynamic>;
    final data = apiResponse['data'] as Map<String, dynamic>;
    final loginData = LoginData.fromJson(data);
    
    // Store token
    await _secureStorage.writeToken(loginData.token);
    
    return loginData;
  }

  /// Register a new account
  Future<void> register(RegisterRequest request) async {
    await _dio.post('/auth/register', data: request.toJson());
  }

  /// Verify account with email code
  Future<void> verifyAccount(VerifyAccountRequest request) async {
    await _dio.post('/auth/verify-account', data: request.toJson());
  }

  /// Resend verification code
  Future<void> resendCode(ResendCodeRequest request) async {
    await _dio.post('/auth/resend-code', data: request.toJson());
  }

  /// Send forget password email
  Future<void> sendForgetPasswordEmail(ForgetPasswordEmailRequest request) async {
    await _dio.post('/auth/forget-password/email', data: request.toJson());
  }

  /// Verify reset code and get reset token
  Future<VerifyResetCodeData> verifyResetCode(VerifyResetCodeRequest request) async {
    final response = await _dio.post('/auth/forget-password/code', data: request.toJson());
    final apiResponse = response.data as Map<String, dynamic>;
    final data = apiResponse['data'] as Map<String, dynamic>;
    return VerifyResetCodeData.fromJson(data);
  }

  /// Reset password with token
  Future<void> resetPassword(ResetPasswordRequest request, String resetToken) async {
    await _dio.post(
      '/auth/forget-password/reset',
      data: request.toJson(),
      options: Options(headers: {'Authorization': 'Bearer $resetToken'}),
    );
  }

  /// Get current user profile
  Future<User> getProfile() async {
    final response = await _dio.get('/users/profile/me');
    return User.fromJson(response.data as Map<String, dynamic>);
  }

  /// Update user profile
  Future<User> updateProfile(Map<String, dynamic> data) async {
    final response = await _dio.put('/users', data: data);
    return User.fromJson(response.data as Map<String, dynamic>);
  }

  /// Logout (clear token)
  Future<void> logout() async {
    await _secureStorage.deleteToken();
  }

  /// Check if user is logged in
  Future<bool> isLoggedIn() async {
    final token = await _secureStorage.readToken();
    return token != null && token.isNotEmpty;
  }

  /// Get stored token
  Future<String?> getToken() => _secureStorage.readToken();

  /// Search users by username or email
  /// Only accessible by admin and agency_owner
  Future<List<User>> searchUsers({
    required String query,
    String? role,
    int limit = 20,
    int page = 1,
  }) async {
    final response = await _dio.get(
      '/users/search',
      queryParameters: {
        'q': query,
        if (role != null) 'role': role,
        'limit': limit,
        'page': page,
      },
    );
    
    final data = response.data as Map<String, dynamic>;
    final users = (data['data'] as List<dynamic>)
        .map((e) => User.fromJson(e as Map<String, dynamic>))
        .toList();
    return users;
  }
}

/// Provider for AuthRepository
final authRepositoryProvider = Provider<AuthRepository>((ref) {
  return AuthRepository(
    dio: ref.watch(usersDioProvider),
    secureStorage: ref.watch(secureStorageProvider),
  );
});

