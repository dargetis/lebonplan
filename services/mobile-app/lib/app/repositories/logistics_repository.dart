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
    UpdateTransporterRequest request,
  ) async {
    final response = await _dio.put(
      '/agencies/$agencyId/transporters/$transporterId',
      data: request.toJson(),
    );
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
    UpdateRelayPointRequest request,
  ) async {
    final response = await _dio.put(
      '/agencies/$agencyId/relay-points/$relayPointId',
      data: request.toJson(),
    );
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

  Future<Transporter> updateTransporter(
    String transporterId,
    UpdateTransporterRequest request,
  ) async {
    final response = await _dio.put(
      '/transporters/$transporterId',
      data: request.toJson(),
    );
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

  Future<RelayPoint> updateRelayPoint(
    String relayPointId,
    UpdateRelayPointRequest request,
  ) async {
    final response = await _dio.put(
      '/relay-points/$relayPointId',
      data: request.toJson(),
    );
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

  Future<List<DeliveryStep>> getMyDeliverySteps({
    String status = 'all',
    String? transporterId,
  }) async {
    final params = <String, dynamic>{'status': status};
    if (transporterId != null && transporterId.isNotEmpty) {
      params['transporterId'] = transporterId;
    }
    final response = await _dio.get('/deliveries/my-steps', queryParameters: params);
    final data = response.data;
    if (data is List) {
      return data
          .whereType<Map<String, dynamic>>()
          .map(DeliveryStep.fromJson)
          .toList();
    }
    if (data is Map<String, dynamic>) {
      final list = data['data'];
      if (list is List) {
        return list
            .whereType<Map<String, dynamic>>()
            .map(DeliveryStep.fromJson)
            .toList();
      }
    }
    return [];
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

  // ============ Agency deliveries & transport tasks ============

  Future<List<AgencyDeliveryStep>> getAgencyDeliveries(
    String agencyId, {
    String? status,
    int limit = 20,
    int offset = 0,
  }) async {
    final params = <String, dynamic>{'limit': limit, 'offset': offset};
    if (status != null) params['status'] = status;
    final response = await _dio.get(
      '/agencies/$agencyId/deliveries',
      queryParameters: params,
    );
    return AgencyDeliveryStep.parseList(response.data);
  }

  Future<List<AgencyDeliveryStep>> getAgencyTransportTasks(
    String agencyId,
  ) async {
    final response = await _dio.get('/agencies/$agencyId/transport-tasks');
    return AgencyDeliveryStep.parseList(response.data);
  }

  Future<AgencyDeliveryStep> assignAgencyTransporter({
    required String agencyId,
    required String deliveryId,
    required String stepId,
    required String newTransporterId,
  }) async {
    final response = await _dio.put(
      '/agencies/$agencyId/deliveries/$deliveryId/steps/$stepId/assign-transporter',
      data: {'newTransporterId': newTransporterId},
    );
    final data = response.data;
    if (data is Map<String, dynamic>) {
      return AgencyDeliveryStep.fromJson(data);
    }
    throw Exception('Réponse inattendue lors de l\'assignation.');
  }

  Future<AgencyDeliveryStep> reassignAgencyTransporter({
    required String agencyId,
    required String deliveryId,
    required String stepId,
    required String newTransporterId,
  }) async {
    final response = await _dio.put(
      '/agencies/$agencyId/deliveries/$deliveryId/steps/$stepId/reassign-transporter',
      data: {'newTransporterId': newTransporterId},
    );
    final data = response.data;
    if (data is Map<String, dynamic>) {
      return AgencyDeliveryStep.fromJson(data);
    }
    throw Exception('Réponse inattendue lors de la réassignation.');
  }

  // ============ Transporter my-packages & marketplace ============

  Future<List<TransporterPackage>> getMyPackages({
    String status = 'all',
    String? transporterId,
  }) async {
    final params = <String, dynamic>{'status': status};
    if (transporterId != null && transporterId.isNotEmpty) {
      params['transporterId'] = transporterId;
    }
    final response = await _dio.get(
      '/deliveries/my-packages',
      queryParameters: params,
    );
    return TransporterPackage.parseList(response.data);
  }

  Future<List<AgencyDeliveryStep>> getTransportTaskMarketplace({
    String? transporterId,
  }) async {
    final params = <String, dynamic>{};
    if (transporterId != null && transporterId.isNotEmpty) {
      params['transporterId'] = transporterId;
    }
    final response = await _dio.get(
      '/deliveries/transport-tasks',
      queryParameters: params,
    );
    return AgencyDeliveryStep.parseList(response.data);
  }

  Future<void> claimTransportTask({
    required String deliveryId,
    required String stepId,
  }) async {
    await _dio.post(
      '/deliveries/$deliveryId/steps/$stepId/claim-transport',
    );
  }

  // ============ Agency invitations ============

  Future<AgencyInvitationCode> getMyAgencyInvitationCode() async {
    final response = await _dio.get('/agencies/me/invitation-code');
    return AgencyInvitationCode.fromJson(
        response.data as Map<String, dynamic>);
  }

  Future<AgencyInvitationCode> regenerateMyAgencyInvitationCode() async {
    final response =
        await _dio.post('/agencies/me/invitation-code/regenerate');
    return AgencyInvitationCode.fromJson(
        response.data as Map<String, dynamic>);
  }

  Future<AgencyAttachmentRequest> requestAgencyAttachment(
    CreateAgencyAttachmentRequest request,
  ) async {
    final response = await _dio.post(
      '/agencies/invitations/requests',
      data: request.toJson(),
    );
    return AgencyAttachmentRequest.fromJson(
        response.data as Map<String, dynamic>);
  }

  Future<List<AgencyAttachmentRequest>> getMyAgencyAttachmentRequests() async {
    final response = await _dio.get('/agencies/invitations/requests/mine');
    return _parseAttachmentList(response.data);
  }

  Future<AgencyAttachmentRequest> cancelAgencyAttachmentRequest(
    String requestId,
  ) async {
    final response = await _dio.post(
      '/agencies/invitations/requests/$requestId/cancel',
    );
    return AgencyAttachmentRequest.fromJson(
        response.data as Map<String, dynamic>);
  }

  Future<List<AgencyAttachmentRequest>> getAgencyAttachmentInbox() async {
    final response = await _dio.get('/agencies/me/invitations/requests');
    return _parseAttachmentList(response.data);
  }

  Future<AgencyAttachmentRequest> approveAgencyAttachmentRequest(
    String requestId,
  ) async {
    final response = await _dio.post(
      '/agencies/me/invitations/requests/$requestId/approve',
    );
    return AgencyAttachmentRequest.fromJson(
        response.data as Map<String, dynamic>);
  }

  Future<AgencyAttachmentRequest> rejectAgencyAttachmentRequest(
    String requestId, {
    String? reason,
  }) async {
    final response = await _dio.post(
      '/agencies/me/invitations/requests/$requestId/reject',
      data: <String, dynamic>{
        if (reason != null && reason.isNotEmpty) 'reason': reason,
      },
    );
    return AgencyAttachmentRequest.fromJson(
        response.data as Map<String, dynamic>);
  }

  List<AgencyAttachmentRequest> _parseAttachmentList(dynamic data) {
    List<dynamic> raw;
    if (data is List) {
      raw = data;
    } else if (data is Map && data['data'] is List) {
      raw = data['data'] as List;
    } else if (data is Map && data['requests'] is List) {
      raw = data['requests'] as List;
    } else {
      return const [];
    }
    return raw
        .whereType<Map<String, dynamic>>()
        .map(AgencyAttachmentRequest.fromJson)
        .toList();
  }

  // ============ KYC ============

  /// Returns the API path prefix for the given actor's KYC documents.
  String _kycBasePath(KycActorType actor, String actorId) {
    return switch (actor) {
      KycActorType.transporter => '/transporters/$actorId/kyc-documents',
      KycActorType.relayPoint => '/relay-points/$actorId/kyc-documents',
      KycActorType.agency => '/agencies/me/kyc-documents',
    };
  }

  Future<List<KycDocument>> listKycDocuments({
    required KycActorType actor,
    required String actorId,
  }) async {
    final response = await _dio.get(_kycBasePath(actor, actorId));
    final data = response.data;
    List<dynamic> rawList;
    if (data is List) {
      rawList = data;
    } else if (data is Map && data['data'] is List) {
      rawList = data['data'] as List;
    } else if (data is Map && data['documents'] is List) {
      rawList = data['documents'] as List;
    } else {
      return [];
    }
    return rawList
        .whereType<Map<String, dynamic>>()
        .map(KycDocument.fromJson)
        .toList();
  }

  /// Uploads a KYC document using multipart/form-data.
  ///
  /// The OpenAPI doc declares `application/json`, but the underlying NestJS
  /// controller uses `FileInterceptor`, which expects multipart with a
  /// `file` field plus the `documentType` body field.
  Future<KycDocument> uploadKycDocument({
    required KycActorType actor,
    required String actorId,
    required String documentType,
    required String filePath,
    String? filename,
    void Function(int sent, int total)? onProgress,
  }) async {
    final formData = FormData.fromMap({
      'documentType': documentType,
      'file': await MultipartFile.fromFile(filePath, filename: filename),
    });

    // Do NOT set contentType manually: Dio automatically adds the
    // `multipart/form-data; boundary=...` header when the body is a FormData.
    // Overriding it would strip the boundary and break server-side parsing.
    final response = await _dio.post(
      _kycBasePath(actor, actorId),
      data: formData,
      onSendProgress: onProgress,
    );
    return KycDocument.fromJson(response.data as Map<String, dynamic>);
  }

  /// Returns a downloadable URL or raw bytes for a previously uploaded
  /// document. The endpoint `GET .../kyc-documents/{id}/download` returns
  /// either a redirect to a signed URL or an inline file. We return the
  /// raw response body so that callers can decide how to handle it.
  Future<Response<dynamic>> downloadKycDocument({
    required KycActorType actor,
    required String actorId,
    required String documentId,
  }) async {
    return _dio.get(
      '${_kycBasePath(actor, actorId)}/$documentId/download',
      options: Options(responseType: ResponseType.bytes),
    );
  }

  /// Returns the signed contract template (PDF) for a given actor type.
  Future<List<int>> downloadKycContractTemplate(KycActorType actor) async {
    final response = await _dio.get(
      '/kyc/contracts/${actor.apiPath}/template',
      options: Options(responseType: ResponseType.bytes),
    );
    final data = response.data;
    if (data is List<int>) return data;
    if (data is List) return data.cast<int>();
    throw Exception('Réponse inattendue lors du téléchargement du contrat.');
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
