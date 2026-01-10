import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../env.dart';
import '../storage/secure_storage.dart';

/// Custom API Exception with message from backend
class ApiException implements Exception {
  ApiException({
    required this.message,
    required this.statusCode,
  });

  final String message;
  final int statusCode;

  @override
  String toString() => message;

  /// Extract API error message from DioException
  static ApiException fromDioException(DioException error) {
    String message = 'Une erreur est survenue';
    int statusCode = error.response?.statusCode ?? 500;

    // Try to extract message from response
    if (error.response?.data != null) {
      final data = error.response!.data;
      if (data is Map<String, dynamic>) {
        message = data['message'] ?? message;
      } else if (data is String) {
        message = data;
      }
    } else if (error.type == DioExceptionType.connectionTimeout) {
      message = 'Délai de connexion dépassé';
    } else if (error.type == DioExceptionType.receiveTimeout) {
      message = 'Délai de réception dépassé';
    } else if (error.type == DioExceptionType.connectionError) {
      message = 'Erreur de connexion. Vérifiez votre connexion internet.';
    }

    return ApiException(message: message, statusCode: statusCode);
  }
}

/// Creates a configured [Dio] instance for API calls.
Dio createDioClient({
  required Uri baseUrl,
  required SecureStorage secureStorage,
}) {
  final dio = Dio(
    BaseOptions(
      baseUrl: baseUrl.toString(),
      connectTimeout: const Duration(seconds: 30),
      receiveTimeout: const Duration(seconds: 30),
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    ),
  );

  // Auth interceptor - adds token to requests
  dio.interceptors.add(
    InterceptorsWrapper(
      onRequest: (options, handler) async {
        final token = await secureStorage.readToken();
        if (token != null && token.isNotEmpty) {
          options.headers['Authorization'] = 'Bearer $token';
        }
        return handler.next(options);
      },
      onError: (error, handler) async {
        // Handle 401 - token expired/invalid
        if (error.response?.statusCode == 401) {
          await secureStorage.deleteToken();
        }
        // Convert to ApiException for better error messages
        final apiException = ApiException.fromDioException(error);
        return handler.reject(
          DioException(
            requestOptions: error.requestOptions,
            response: error.response,
            type: error.type,
            error: apiException,
            message: apiException.message,
          ),
        );
      },
    ),
  );

  return dio;
}

/// Provider for SecureStorage
final secureStorageProvider = Provider<SecureStorage>((ref) {
  return SecureStorage();
});

/// Provider for AppEnv
final appEnvProvider = Provider<AppEnv>((ref) {
  return AppEnv.current;
});

/// Provider for users-service Dio client
final usersDioProvider = Provider<Dio>((ref) {
  final env = ref.watch(appEnvProvider);
  final storage = ref.watch(secureStorageProvider);
  return createDioClient(baseUrl: env.usersServiceBaseUrl, secureStorage: storage);
});

/// Provider for logistics-service Dio client
final logisticsDioProvider = Provider<Dio>((ref) {
  final env = ref.watch(appEnvProvider);
  final storage = ref.watch(secureStorageProvider);
  return createDioClient(baseUrl: env.logisticsServiceBaseUrl, secureStorage: storage);
});

/// Provider for notifications-service Dio client
final notificationsDioProvider = Provider<Dio>((ref) {
  final env = ref.watch(appEnvProvider);
  final storage = ref.watch(secureStorageProvider);
  return createDioClient(baseUrl: env.notificationsServiceBaseUrl, secureStorage: storage);
});
