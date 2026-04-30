import 'package:dio/dio.dart';
import 'dio_client.dart';

/// Centralised extractor for backend errors.
///
/// Resolution order :
/// 1. `DioException.error as ApiException` (already mapped by interceptor)
/// 2. `response.data['message']` (string or list)
/// 3. HTTP status code → French fallback message
/// 4. Caller-provided `fallback`
class ApiErrorHandler {
  const ApiErrorHandler._();

  /// Returns a human-readable French error message from any thrown object.
  ///
  /// [overrides] allows callers to customise the message for specific
  /// HTTP codes (e.g. `{409: 'Vous avez déjà un profil transporteur.'}`).
  /// [fallback] is used when nothing else matches (default: generic message).
  static String extract(
    Object error, {
    Map<int, String> overrides = const {},
    String fallback = 'Une erreur est survenue. Veuillez réessayer.',
  }) {
    if (error is DioException) {
      // Per-call override takes precedence on the matched status.
      final code = error.response?.statusCode;
      if (code != null && overrides.containsKey(code)) {
        return overrides[code]!;
      }

      // Backend-mapped ApiException via dio interceptor.
      final inner = error.error;
      if (inner is ApiException && inner.message.trim().isNotEmpty) {
        return inner.message;
      }

      // Raw response payload : `{ message: '...' | ['...', '...'] }`.
      final data = error.response?.data;
      if (data is Map<String, dynamic>) {
        final message = data['message'];
        if (message is String && message.trim().isNotEmpty) return message;
        if (message is List && message.isNotEmpty) {
          return message.map((e) => e.toString()).join(', ');
        }
        final detail = data['error'];
        if (detail is String && detail.trim().isNotEmpty) return detail;
      }

      // Common HTTP status fallbacks.
      switch (code) {
        case 400:
          return 'Données invalides. Vérifiez les champs et réessayez.';
        case 401:
          return 'Vous n\'êtes pas authentifié. Reconnectez-vous.';
        case 403:
          return 'Accès refusé. Vous n\'avez pas la permission requise.';
        case 404:
          return 'Ressource introuvable.';
        case 409:
          return 'Conflit : la ressource existe déjà.';
        case 422:
          return 'Validation échouée. Vérifiez les champs obligatoires.';
        case 500:
        case 502:
        case 503:
          return 'Le service est temporairement indisponible. Réessayez plus tard.';
      }

      // Network-level errors.
      switch (error.type) {
        case DioExceptionType.connectionTimeout:
          return 'Délai de connexion dépassé. Vérifiez votre réseau.';
        case DioExceptionType.receiveTimeout:
        case DioExceptionType.sendTimeout:
          return 'Délai dépassé. Réessayez.';
        case DioExceptionType.connectionError:
          return 'Erreur de connexion. Vérifiez votre internet.';
        case DioExceptionType.cancel:
          return 'Requête annulée.';
        default:
          break;
      }
    }

    if (error is ApiException && error.message.trim().isNotEmpty) {
      return error.message;
    }

    return fallback;
  }

  /// Returns the HTTP status code from a DioException, or null.
  static int? statusCode(Object error) {
    if (error is DioException) return error.response?.statusCode;
    return null;
  }

  /// True if the error matches a "conflict / already exists" backend response.
  /// Used by become_* screens to gracefully treat 409 as "profile already created".
  static bool isConflict(Object error) => statusCode(error) == 409;
}
