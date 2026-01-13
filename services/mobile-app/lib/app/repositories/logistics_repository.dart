import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../api/dio_client.dart';
import '../models/models.dart';

class LogisticsRepository {
  LogisticsRepository({required Dio dio}) : _dio = dio;

  final Dio _dio;

  // ============ Agency ============

  /// Get my agency (for agency_owner)
  Future<Agency> getMyAgency() async {
    try {
      final response = await _dio.get('/agencies/me');
      print('Agency response: ${response.data}');
      return Agency.fromJson(response.data as Map<String, dynamic>);
    } catch (e) {
      print('Error fetching my agency: $e');
      rethrow;
    }
  }

  /// Register a new agency
  Future<Agency> registerAgency(RegisterAgencyRequest request) async {
    final response = await _dio.post('/agencies/register', data: request.toJson());
    return Agency.fromJson(response.data as Map<String, dynamic>);
  }

  /// Update my agency
  Future<Agency> updateMyAgency(UpdateAgencyRequest request) async {
    final response = await _dio.put('/agencies/me/update', data: request.toJson());
    return Agency.fromJson(response.data as Map<String, dynamic>);
  }

  // ============ Transporters (Agency Owner) ============

  /// Get transporters for an agency
  Future<List<Transporter>> getAgencyTransporters(String agencyId) async {
    try {
      final response = await _dio.get('/agencies/$agencyId/transporters');
      final data = response.data;
      
      // Handle different response formats
      List<dynamic> list;
      if (data is List) {
        list = data;
      } else if (data is Map && data.containsKey('data')) {
        list = data['data'] as List;
      } else {
        return [];
      }
      
      return list.map((e) => Transporter.fromJson(e as Map<String, dynamic>)).toList();
    } catch (e) {
      print('Error fetching agency transporters: $e');
      rethrow;
    }
  }

  /// Create transporter for agency
  Future<Transporter> createTransporter(String agencyId, CreateTransporterRequest request) async {
    final response = await _dio.post('/agencies/$agencyId/transporters', data: request.toJson());
    return Transporter.fromJson(response.data as Map<String, dynamic>);
  }

  /// Update transporter
  Future<Transporter> updateTransporter(
    String agencyId,
    String transporterId,
    Map<String, dynamic> data,
  ) async {
    final response = await _dio.put('/agencies/$agencyId/transporters/$transporterId', data: data);
    return Transporter.fromJson(response.data as Map<String, dynamic>);
  }

  /// Delete transporter
  Future<void> deleteTransporter(String agencyId, String transporterId) async {
    await _dio.delete('/agencies/$agencyId/transporters/$transporterId');
  }

  // ============ Relay Points (Agency Owner) ============

  /// Get relay points for an agency
  Future<List<RelayPoint>> getAgencyRelayPoints(String agencyId) async {
    try {
      final response = await _dio.get('/agencies/$agencyId/relay-points');
      final data = response.data;
      
      // Handle different response formats
      List<dynamic> list;
      if (data is List) {
        list = data;
      } else if (data is Map && data.containsKey('data')) {
        list = data['data'] as List;
      } else {
        return [];
      }
      
      return list.map((e) => RelayPoint.fromJson(e as Map<String, dynamic>)).toList();
    } catch (e) {
      print('Error fetching agency relay points: $e');
      rethrow;
    }
  }

  /// Create relay point for agency
  Future<RelayPoint> createRelayPoint(String agencyId, CreateRelayPointRequest request) async {
    final response = await _dio.post('/agencies/$agencyId/relay-points', data: request.toJson());
    return RelayPoint.fromJson(response.data as Map<String, dynamic>);
  }

  /// Update relay point
  Future<RelayPoint> updateRelayPoint(
    String agencyId,
    String relayPointId,
    Map<String, dynamic> data,
  ) async {
    final response = await _dio.put('/agencies/$agencyId/relay-points/$relayPointId', data: data);
    return RelayPoint.fromJson(response.data as Map<String, dynamic>);
  }

  /// Delete relay point
  Future<void> deleteRelayPoint(String agencyId, String relayPointId) async {
    await _dio.delete('/agencies/$agencyId/relay-points/$relayPointId');
  }

  // ============ Transporters (for transporter user) ============

  /// Get transporters by representant ID
  Future<List<Transporter>> getTransportersByRepresentant(String representantId) async {
    final response = await _dio.get('/transporters/by-representant/$representantId');
    final list = response.data as List;
    return list.map((e) => Transporter.fromJson(e as Map<String, dynamic>)).toList();
  }

  // ============ Relay Points (for relay point representative) ============

  /// Get relay points by representant ID
  Future<List<RelayPoint>> getRelayPointsByRepresentant(String representantId) async {
    final response = await _dio.get('/relay-points/by-representant/$representantId');
    final list = response.data as List;
    return list.map((e) => RelayPoint.fromJson(e as Map<String, dynamic>)).toList();
  }

  // ============ Deliveries (Transporter) ============

  /// Get my delivery steps
  Future<List<DeliveryStep>> getMyDeliverySteps({String status = 'all'}) async {
    final response = await _dio.get('/deliveries/my-steps', queryParameters: {'status': status});
    final list = response.data as List;
    return list.map((e) => DeliveryStep.fromJson(e as Map<String, dynamic>)).toList();
  }

  // ============ Packages (Relay Point) ============

  /// Get packages at relay point
  Future<List<PackageAtRelayPoint>> getPackagesAtRelayPoint(
    String relayPointId, {
    String status = 'current',
  }) async {
    final response = await _dio.get(
      '/packages/at-relay-point/$relayPointId',
      queryParameters: {'status': status},
    );
    final list = response.data as List;
    return list.map((e) => PackageAtRelayPoint.fromJson(e as Map<String, dynamic>)).toList();
  }

  // ============ Tracking ============

  /// Get tracking info by code
  Future<TrackingResponse> getTracking(String trackingCode) async {
    final response = await _dio.get('/packages/$trackingCode/tracking');
    return TrackingResponse.fromJson(response.data as Map<String, dynamic>);
  }

  // ============ Scan ============

  /// Scan QR code
  Future<ScanQRCodeResponse> scanQRCode(ScanQRCodeRequest request) async {
    final response = await _dio.post('/packages/scan', data: request.toJson());
    return ScanQRCodeResponse.fromJson(response.data as Map<String, dynamic>);
  }

  // ============ Users Search (for agency owner) ============

  /// Search users (for associating as representant)
  Future<List<Map<String, dynamic>>> searchUsers(String query) async {
    final dio = _dio; // Uses logistics dio, but we need users service
    // Note: This should use users service, but we keep it simple
    // The actual implementation should use usersDioProvider
    final response = await dio.get('/users/search', queryParameters: {'q': query});
    final data = response.data as Map<String, dynamic>;
    final list = data['data'] as List;
    return list.map((e) => e as Map<String, dynamic>).toList();
  }
}

/// Provider for LogisticsRepository
final logisticsRepositoryProvider = Provider<LogisticsRepository>((ref) {
  return LogisticsRepository(dio: ref.watch(logisticsDioProvider));
});

/// Provider for users search (uses users service)
final usersSearchRepositoryProvider = Provider<UsersSearchRepository>((ref) {
  return UsersSearchRepository(dio: ref.watch(usersDioProvider));
});

class UsersSearchRepository {
  UsersSearchRepository({required Dio dio}) : _dio = dio;
  final Dio _dio;

  /// Search users by query
  Future<List<Map<String, dynamic>>> searchUsers(String query) async {
    final response = await _dio.get('/users/search', queryParameters: {'q': query});
    final data = response.data as Map<String, dynamic>;
    final list = data['data'] as List;
    return list.map((e) => e as Map<String, dynamic>).toList();
  }
}

