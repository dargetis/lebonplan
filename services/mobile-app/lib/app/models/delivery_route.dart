class DeliveryRoute {
  const DeliveryRoute({
    required this.deliveryId,
    required this.packageId,
    required this.trackingCode,
    required this.status,
    required this.steps,
    required this.totalSteps,
    required this.completedSteps,
    required this.progressPercentage,
    this.currentStep,
    this.nextStep,
    this.estimatedDelivery,
  });

  final String deliveryId;
  final String packageId;
  final String trackingCode;
  final String status;
  final List<RouteStep> steps;
  final int totalSteps;
  final int completedSteps;
  final double progressPercentage;
  final RouteStep? currentStep;
  final RouteStep? nextStep;
  final DateTime? estimatedDelivery;

  factory DeliveryRoute.fromJson(Map<String, dynamic> json) {
    final stepsJson = json['steps'];
    final steps = stepsJson is List
        ? stepsJson
            .whereType<Map<String, dynamic>>()
            .map(RouteStep.fromJson)
            .toList()
        : <RouteStep>[];

    return DeliveryRoute(
      deliveryId: json['deliveryId']?.toString() ?? '',
      packageId: json['packageId']?.toString() ?? '',
      trackingCode: json['trackingCode']?.toString() ?? '',
      status: json['status']?.toString() ?? '',
      steps: steps,
      totalSteps: (json['totalSteps'] as num?)?.toInt() ?? steps.length,
      completedSteps: (json['completedSteps'] as num?)?.toInt() ?? 0,
      progressPercentage: (json['progressPercentage'] as num?)?.toDouble() ?? 0,
      currentStep: json['currentStep'] is Map<String, dynamic>
          ? RouteStep.fromJson(json['currentStep'] as Map<String, dynamic>)
          : null,
      nextStep: json['nextStep'] is Map<String, dynamic>
          ? RouteStep.fromJson(json['nextStep'] as Map<String, dynamic>)
          : null,
      estimatedDelivery: json['estimatedDelivery'] != null
          ? DateTime.tryParse(json['estimatedDelivery'].toString())
          : null,
    );
  }
}

class RouteStep {
  const RouteStep({
    required this.id,
    this.stepNumber,
    this.type,
    this.status,
    this.description,
    this.handlerType,
    this.handlerId,
    this.recipientType,
    this.recipientId,
    this.relayPointId,
    this.relayPointName,
    this.relayPointCity,
    this.customLocation,
    this.startedAt,
    this.completedAt,
    this.estimatedArrival,
  });

  final String id;
  final int? stepNumber;
  final String? type;
  final String? status;
  final String? description;
  final String? handlerType;
  final String? handlerId;
  final String? recipientType;
  final String? recipientId;
  final String? relayPointId;
  final String? relayPointName;
  final String? relayPointCity;
  final String? customLocation;
  final DateTime? startedAt;
  final DateTime? completedAt;
  final DateTime? estimatedArrival;

  factory RouteStep.fromJson(Map<String, dynamic> json) {
    return RouteStep(
      id: json['id']?.toString() ?? json['stepId']?.toString() ?? '',
      stepNumber: (json['stepNumber'] as num?)?.toInt(),
      type: json['type']?.toString(),
      status: json['status']?.toString(),
      description: json['description']?.toString(),
      handlerType: json['handlerType']?.toString(),
      handlerId: json['handlerId']?.toString(),
      recipientType: json['recipientType']?.toString(),
      recipientId: json['recipientId']?.toString(),
      relayPointId: json['relayPointId']?.toString(),
      relayPointName: json['relayPointName']?.toString(),
      relayPointCity: json['relayPointCity']?.toString(),
      customLocation: json['customLocation']?.toString(),
      startedAt: json['startedAt'] != null
          ? DateTime.tryParse(json['startedAt'].toString())
          : null,
      completedAt: json['completedAt'] != null
          ? DateTime.tryParse(json['completedAt'].toString())
          : null,
      estimatedArrival: json['estimatedArrival'] != null
          ? DateTime.tryParse(json['estimatedArrival'].toString())
          : null,
    );
  }
}

class SearchRelayPointsResponse {
  const SearchRelayPointsResponse({
    required this.relayPoints,
    required this.total,
  });

  final List<Map<String, dynamic>> relayPoints;
  final int total;

  factory SearchRelayPointsResponse.fromJson(Map<String, dynamic> json) {
    final list = json['relayPoints'];
    return SearchRelayPointsResponse(
      relayPoints: list is List
          ? list.whereType<Map<String, dynamic>>().toList()
          : [],
      total: (json['total'] as num?)?.toInt() ?? 0,
    );
  }
}

class AdminDeliveriesResponse {
  const AdminDeliveriesResponse({
    required this.deliveries,
    required this.total,
    required this.hasMore,
  });

  final List<AdminDelivery> deliveries;
  final int total;
  final bool hasMore;

  factory AdminDeliveriesResponse.fromJson(Map<String, dynamic> json) {
    final list = json['deliveries'];
    final pagination = json['pagination'] as Map<String, dynamic>?;
    return AdminDeliveriesResponse(
      deliveries: list is List
          ? list
              .whereType<Map<String, dynamic>>()
              .map(AdminDelivery.fromJson)
              .toList()
          : [],
      total: (pagination?['total'] as num?)?.toInt() ?? 0,
      hasMore: pagination?['hasMore'] == true,
    );
  }
}

class AdminDelivery {
  const AdminDelivery({
    required this.id,
    this.packageId,
    this.status,
    this.createdAt,
    this.startedAt,
    this.estimatedEnd,
    this.completedAt,
  });

  final String id;
  final String? packageId;
  final String? status;
  final DateTime? createdAt;
  final DateTime? startedAt;
  final DateTime? estimatedEnd;
  final DateTime? completedAt;

  factory AdminDelivery.fromJson(Map<String, dynamic> json) {
    return AdminDelivery(
      id: json['id']?.toString() ?? '',
      packageId: json['packageId']?.toString(),
      status: json['status']?.toString(),
      createdAt: json['createdAt'] != null
          ? DateTime.tryParse(json['createdAt'].toString())
          : null,
      startedAt: json['startedAt'] != null
          ? DateTime.tryParse(json['startedAt'].toString())
          : null,
      estimatedEnd: json['estimatedEnd'] != null
          ? DateTime.tryParse(json['estimatedEnd'].toString())
          : null,
      completedAt: json['completedAt'] != null
          ? DateTime.tryParse(json['completedAt'].toString())
          : null,
    );
  }
}
