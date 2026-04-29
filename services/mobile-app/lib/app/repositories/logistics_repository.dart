import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../api/dio_client.dart';
import '../models/models.dart';

class LogisticsRepository {
  LogisticsRepository({required Dio dio}) : _dio = dio;

  final Dio _dio;

  // ============ Agency ============

  Future<Agency> getMyAgency() async {
    final response = await _dio.get('/agencies/me');
    return Agency.fromJson(response.data as Map<String, dynamic>);
  }

  Future<Agency> registerAgency(RegisterAgencyRequest request) async {
    final response = await _dio.post('/agencies/register', data: request.toJson());
    return Agency.fromJson(response.data as Map<String, dynamic>);
  }

  Future<Agency> updateMyAgency(UpdateAgencyRequest request) async {
    final response = await _dio.put('/agencies/me/update', data: request.toJson());
    return Agency.fromJson(response.data as Map<String, dynamic>);
  }

  // ============ Transporters (Agency Owner) ============

  Future<List<Transporter>> getAgencyTransporters(String agencyId) async {
    final response = await _dio.get('/agencies/$agencyId/transporters');
    final data = response.data;
    List<dynamic> list;
    if (data is List) {
      list = data;
    } else if (data is Map && data.containsKey('data')) {
      list = data['data'] as List;
    } else {
      return [];
    }
    return list.map((e) => Transporter.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<Transporter> createTransporter(String agencyId, CreateTransporterRequest request) async {
    final response = await _dio.post('/agencies/$agencyId/transporters', data: request.toJson());
    return Transporter.fromJson(response.data as Map<String, dynamic>);
  }

  Future<Transporter> updateAgencyTransporter(
    String agencyId,
    String transporterId,
    Map<String, dynamic> data,
  ) async {
    final response = await _dio.put('/agencies/$agencyId/transporters/$transporterId', data: data);
    return Transporter.fromJson(response.data as Map<String, dynamic>);
  }

  Future<void> deleteAgencyTransporter(String agencyId, String transporterId) async {
    await _dio.delete('/agencies/$agencyId/transporters/$transporterId');
  }

  // ============ Relay Points (Agency Owner) ============

  Future<List<RelayPoint>> getAgencyRelayPoints(String agencyId) async {
    final response = await _dio.get('/agencies/$agencyId/relay-points');
    final data = response.data;
    List<dynamic> list;
    if (data is List) {
      list = data;
    } else if (data is Map && data.containsKey('data')) {
      list = data['data'] as List;
    } else {
      return [];
    }
    return list.map((e) => RelayPoint.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<RelayPoint> createRelayPoint(String agencyId, CreateRelayPointRequest request) async {
    final response = await _dio.post('/agencies/$agencyId/relay-points', data: request.toJson());
    return RelayPoint.fromJson(response.data as Map<String, dynamic>);
  }

  Future<RelayPoint> updateAgencyRelayPoint(
    String agencyId,
    String relayPointId,
    Map<String, dynamic> data,
  ) async {
    final response = await _dio.put('/agencies/$agencyId/relay-points/$relayPointId', data: data);
    return RelayPoint.fromJson(response.data as Map<String, dynamic>);
  }

  Future<void> deleteAgencyRelayPoint(String agencyId, String relayPointId) async {
    await _dio.delete('/agencies/$agencyId/relay-points/$relayPointId');
  }

  // ============ Transporters (own profile) ============

  Future<List<Transporter>> getTransportersByRepresentant(String representantId) async {
    final response = await _dio.get('/transporters/by-representant/$representantId');
    final list = response.data as List;
    return list.map((e) => Transporter.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<Transporter> updateTransporter(String transporterId, Map<String, dynamic> data) async {
    final response = await _dio.put('/transporters/$transporterId', data: data);
    return Transporter.fromJson(response.data as Map<String, dynamic>);
  }

  Future<Transporter> becomeTransporter(BecomeTransporterRequest request) async {
    final response = await _dio.post('/transporters/become', data: request.toJson());
    return Transporter.fromJson(response.data as Map<String, dynamic>);
  }

  // ============ Relay Points (own profile) ============

  Future<List<RelayPoint>> getRelayPointsByRepresentant(String representantId) async {
    final response = await _dio.get('/relay-points/by-representant/$representantId');
    final list = response.data as List;
    return list.map((e) => RelayPoint.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<RelayPoint> getRelayPointById(String id) async {
    final response = await _dio.get('/relay-points/$id');
    return RelayPoint.fromJson(response.data as Map<String, dynamic>);
  }

  Future<RelayPoint> updateRelayPoint(String relayPointId, Map<String, dynamic> data) async {
    final response = await _dio.put('/relay-points/$relayPointId', data: data);
    return RelayPoint.fromJson(response.data as Map<String, dynamic>);
  }

  Future<RelayPoint> becomeRelayPoint(BecomeRelayPointRequest request) async {
    final response = await _dio.post('/relay-points/become', data: request.toJson());
    return RelayPoint.fromJson(response.data as Map<String, dynamic>);
  }

  Future<List<RelayPoint>> searchRelayPoints({
    String? address,
    String? city,
    double? latitude,
    double? longitude,
    double? radiusKm,
    int? packageWeightGrams,
    int? packageHeightCm,
    int? packageWidthCm,
  }) async {
    final params = <String, dynamic>{};
    if (address != null) params['address'] = address;
    if (city != null) params['city'] = city;
    if (latitude != null) params['latitude'] = latitude;
    if (longitude != null) params['longitude'] = longitude;
    if (radiusKm != null) params['radiusKm'] = radiusKm;
    if (packageWeightGrams != null) params['packageWeightGrams'] = packageWeightGrams;
    if (packageHeightCm != null) params['packageHeightCm'] = packageHeightCm;
    if (packageWidthCm != null) params['packageWidthCm'] = packageWidthCm;

    final response = await _dio.get('/relay-points/search', queryParameters: params);
    final data = response.data;
    if (data is Map<String, dynamic>) {
      final list = data['relayPoints'];
      if (list is List) {
        return list
            .whereType<Map<String, dynamic>>()
            .map(RelayPoint.fromJson)
            .toList();
      }
    }
    if (data is List) {
      return data.map((e) => RelayPoint.fromJson(e as Map<String, dynamic>)).toList();
    }
    return [];
  }

  Future<List<RelayPoint>> getActiveRelayPoints({
    int? packageWeightGrams,
    int? packageHeightCm,
    int? packageWidthCm,
  }) async {
    final params = <String, dynamic>{};
    if (packageWeightGrams != null) params['packageWeightGrams'] = packageWeightGrams;
    if (packageHeightCm != null) params['packageHeightCm'] = packageHeightCm;
    if (packageWidthCm != null) params['packageWidthCm'] = packageWidthCm;

    final response = await _dio.get('/relay-points/active', queryParameters: params);
    final data = response.data;
    if (data is List) {
      return data.map((e) => RelayPoint.fromJson(e as Map<String, dynamic>)).toList();
    }
    return [];
  }

  // ============ Deliveries ============

  Future<List<DeliveryStep>> getMyDeliverySteps({String status = 'all'}) async {
    final response = await _dio.get('/deliveries/my-steps', queryParameters: {'status': status});
    final list = response.data as List;
    return list.map((e) => DeliveryStep.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<DeliveryRoute> getDeliveryRoute(String deliveryId) async {
    final response = await _dio.get('/deliveries/$deliveryId/route');
    return DeliveryRoute.fromJson(response.data as Map<String, dynamic>);
  }

  // ============ Packages ============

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

  Future<TrackingResponse> getTracking(String trackingCode) async {
    final response = await _dio.get('/packages/$trackingCode/tracking');
    return TrackingResponse.fromJson(response.data as Map<String, dynamic>);
  }

  // ============ Scan ============

  Future<ScanQRCodeResponse> scanQRCode(ScanQRCodeRequest request) async {
    final response = await _dio.post('/packages/scan', data: request.toJson());
    final data = response.data;
    if (data is Map<String, dynamic>) {
      return ScanQRCodeResponse.fromJson(data);
    }
    throw Exception('Format de réponse inattendu du serveur.');
  }

  Future<ScanQRCodeResponse> manualScan({
    required String trackingCode,
    String? location,
  }) async {
    final response = await _dio.post('/packages/manual-scan', data: {
      'trackingCode': trackingCode,
      if (location != null) 'location': location,
    });
    final data = response.data;
    if (data is Map<String, dynamic>) {
      return ScanQRCodeResponse.fromJson(data);
    }
    throw Exception('Format de réponse inattendu du serveur.');
  }

  // ============ Admin: Dashboard ============

  Future<Map<String, dynamic>> getAdminDashboardStats({
    String period = 'month',
    int? limit,
  }) async {
    final params = <String, dynamic>{'period': period};
    if (limit != null) params['limit'] = limit;
    final response = await _dio.get('/admin/dashboard/stats', queryParameters: params);
    return response.data as Map<String, dynamic>;
  }

  // ============ Admin: Deliveries ============

  Future<AdminDeliveriesResponse> getAdminDeliveries({
    int limit = 20,
    int offset = 0,
    String? status,
  }) async {
    final params = <String, dynamic>{'limit': limit, 'offset': offset};
    if (status != null) params['status'] = status;
    final response = await _dio.get('/admin/deliveries', queryParameters: params);
    return AdminDeliveriesResponse.fromJson(response.data as Map<String, dynamic>);
  }

  // ============ Admin: Transporters ============

  Future<List<Transporter>> getAdminTransporters() async {
    final response = await _dio.get('/admin/transporters');
    final data = response.data;
    if (data is List) {
      return data.map((e) => Transporter.fromJson(e as Map<String, dynamic>)).toList();
    }
    if (data is Map && data.containsKey('data')) {
      return (data['data'] as List)
          .map((e) => Transporter.fromJson(e as Map<String, dynamic>))
          .toList();
    }
    return [];
  }

  Future<Transporter> getAdminTransporterById(String id) async {
    final response = await _dio.get('/admin/transporters/$id');
    return Transporter.fromJson(response.data as Map<String, dynamic>);
  }

  Future<Transporter> adminCreateTransporter(CreateTransporterRequest request) async {
    final response = await _dio.post('/admin/transporters', data: request.toJson());
    return Transporter.fromJson(response.data as Map<String, dynamic>);
  }

  Future<Transporter> adminUpdateTransporter(String id, Map<String, dynamic> data) async {
    final response = await _dio.put('/admin/transporters/$id', data: data);
    return Transporter.fromJson(response.data as Map<String, dynamic>);
  }

  Future<void> adminDeleteTransporter(String id) async {
    await _dio.delete('/admin/transporters/$id');
  }

  // ============ Admin: Relay Points ============

  Future<List<RelayPoint>> getAdminRelayPoints() async {
    final response = await _dio.get('/admin/relay-points');
    final data = response.data;
    if (data is List) {
      return data.map((e) => RelayPoint.fromJson(e as Map<String, dynamic>)).toList();
    }
    if (data is Map && data.containsKey('data')) {
      return (data['data'] as List)
          .map((e) => RelayPoint.fromJson(e as Map<String, dynamic>))
          .toList();
    }
    return [];
  }

  Future<RelayPoint> adminCreateRelayPoint(CreateRelayPointRequest request) async {
    final response = await _dio.post('/admin/relay-points', data: request.toJson());
    return RelayPoint.fromJson(response.data as Map<String, dynamic>);
  }

  Future<RelayPoint> adminUpdateRelayPoint(String id, Map<String, dynamic> data) async {
    final response = await _dio.put('/admin/relay-points/$id', data: data);
    return RelayPoint.fromJson(response.data as Map<String, dynamic>);
  }

  Future<void> adminDeleteRelayPoint(String id) async {
    await _dio.delete('/admin/relay-points/$id');
  }

  // ============ Admin: Agencies ============

  Future<List<Agency>> getAdminAgencies() async {
    final response = await _dio.get('/admin/agencies');
    final data = response.data;
    if (data is List) {
      return data.map((e) => Agency.fromJson(e as Map<String, dynamic>)).toList();
    }
    if (data is Map && data.containsKey('data')) {
      return (data['data'] as List)
          .map((e) => Agency.fromJson(e as Map<String, dynamic>))
          .toList();
    }
    return [];
  }

  Future<Agency> getAdminAgencyById(String id) async {
    final response = await _dio.get('/admin/agencies/$id');
    return Agency.fromJson(response.data as Map<String, dynamic>);
  }

  Future<Agency> adminCreateAgency(Map<String, dynamic> data) async {
    final response = await _dio.post('/admin/agencies', data: data);
    return Agency.fromJson(response.data as Map<String, dynamic>);
  }

  Future<Agency> adminUpdateAgency(String id, Map<String, dynamic> data) async {
    final response = await _dio.put('/admin/agencies/$id', data: data);
    return Agency.fromJson(response.data as Map<String, dynamic>);
  }

  Future<void> adminDeleteAgency(String id) async {
    await _dio.delete('/admin/agencies/$id');
  }

  // ============ Users Search ============

  Future<List<Map<String, dynamic>>> searchUsers(String query) async {
    final response = await _dio.get('/users/search', queryParameters: {'q': query});
    final data = response.data as Map<String, dynamic>;
    final list = data['data'] as List;
    return list.map((e) => e as Map<String, dynamic>).toList();
  }
}

final logisticsRepositoryProvider = Provider<LogisticsRepository>((ref) {
  return LogisticsRepository(dio: ref.watch(logisticsDioProvider));
});

final usersSearchRepositoryProvider = Provider<UsersSearchRepository>((ref) {
  return UsersSearchRepository(dio: ref.watch(usersDioProvider));
});

class UsersSearchRepository {
  UsersSearchRepository({required Dio dio}) : _dio = dio;
  final Dio _dio;

  Future<List<Map<String, dynamic>>> searchUsers(String query) async {
    final response = await _dio.get('/users/search', queryParameters: {'q': query});
    final data = response.data as Map<String, dynamic>;
    final list = data['data'] as List;
    return list.map((e) => e as Map<String, dynamic>).toList();
  }
}
