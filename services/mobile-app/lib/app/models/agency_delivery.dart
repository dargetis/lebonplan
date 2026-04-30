/// Flexible delivery/step model used by the agency delivery list and
/// transport task list endpoints.  The backend returns the same flat structure
/// as GET /deliveries/my-steps but enriched with package + actor info.
class AgencyDeliveryStep {
  const AgencyDeliveryStep({
    required this.stepId,
    required this.deliveryId,
    required this.stepStatus,
    this.stepDescription,
    this.stepHandlerType,
    this.stepHandlerId,
    this.stepRecipientType,
    this.stepRecipientId,
    this.relayPointId,
    this.relayPointName,
    this.relayPointCity,
    this.stepStartedAt,
    this.stepCompletedAt,
    required this.packageId,
    required this.packageCode,
    required this.packageStatus,
    this.packageWeightGrams,
    this.packageHeightCm,
    this.packageWidthCm,
    this.deliveryStatus,
    this.deliveryEstimatedEnd,
    this.handlerTransporterId,
    this.handlerTransporterName,
  });

  // Step
  final String stepId;
  final String deliveryId;
  final String stepStatus;
  final String? stepDescription;
  final String? stepHandlerType;
  final String? stepHandlerId;
  final String? stepRecipientType;
  final String? stepRecipientId;
  final String? relayPointId;
  final String? relayPointName;
  final String? relayPointCity;
  final DateTime? stepStartedAt;
  final DateTime? stepCompletedAt;

  // Package
  final String packageId;
  final String packageCode;
  final String packageStatus;
  final int? packageWeightGrams;
  final int? packageHeightCm;
  final int? packageWidthCm;

  // Delivery
  final String? deliveryStatus;
  final DateTime? deliveryEstimatedEnd;

  // Handler transporter (may come expanded)
  final String? handlerTransporterId;
  final String? handlerTransporterName;

  /// True when this is a relay-to-relay transport step with no handler yet.
  bool get isUnassigned =>
      (stepHandlerId == null || stepHandlerId!.isEmpty) &&
      stepHandlerType?.toUpperCase() == 'TRANSPORTER';

  factory AgencyDeliveryStep.fromJson(Map<String, dynamic> json) {
    // handler sub-object
    String? handlerTransporterId;
    String? handlerTransporterName;
    final handlerRaw = json['handler'];
    if (handlerRaw is Map<String, dynamic>) {
      handlerTransporterId = handlerRaw['id']?.toString();
      handlerTransporterName = handlerRaw['name']?.toString();
    }

    // support both flat & nested package/step keys
    String str(List<String> keys) {
      for (final k in keys) {
        if (json.containsKey(k) && json[k] != null) return json[k].toString();
      }
      return '';
    }

    String? nullable(List<String> keys) {
      for (final k in keys) {
        if (json.containsKey(k) && json[k] != null) return json[k].toString();
      }
      return null;
    }

    int? intVal(List<String> keys) {
      for (final k in keys) {
        if (!json.containsKey(k) || json[k] == null) continue;
        final v = json[k];
        if (v is int) return v;
        if (v is double) return v.toInt();
        if (v is String) return int.tryParse(v);
      }
      return null;
    }

    DateTime? dt(List<String> keys) {
      for (final k in keys) {
        if (!json.containsKey(k) || json[k] == null) continue;
        return DateTime.tryParse(json[k].toString());
      }
      return null;
    }

    return AgencyDeliveryStep(
      stepId: str(['stepId', 'id']),
      deliveryId: str(['deliveryId']),
      stepStatus: str(['stepStatus', 'status']),
      stepDescription: nullable(['stepDescription', 'description']),
      stepHandlerType: nullable(['stepHandlerType', 'handlerType']),
      stepHandlerId: nullable(['stepHandlerId', 'handlerId'])
          ?? handlerTransporterId,
      stepRecipientType: nullable(['stepRecipientType', 'recipientType']),
      stepRecipientId: nullable(['stepRecipientId', 'recipientId']),
      relayPointId: nullable(['relayPointId']),
      relayPointName: nullable(['relayPointName']),
      relayPointCity: nullable(['relayPointCity']),
      stepStartedAt: dt(['stepStartedAt', 'startedAt']),
      stepCompletedAt: dt(['stepCompletedAt', 'completedAt']),
      packageId: str(['packageId']),
      packageCode: str(['packageCode', 'trackingCode']),
      packageStatus: str(['packageStatus']),
      packageWeightGrams: intVal(['packageWeightGrams']),
      packageHeightCm: intVal(['packageHeightCm']),
      packageWidthCm: intVal(['packageWidthCm']),
      deliveryStatus: nullable(['deliveryStatus']),
      deliveryEstimatedEnd: dt(['deliveryEstimatedEnd', 'estimatedEnd']),
      handlerTransporterId: handlerTransporterId,
      handlerTransporterName: handlerTransporterName,
    );
  }

  /// Parses a raw list (direct array or wrapped in data/steps/items).
  static List<AgencyDeliveryStep> parseList(dynamic data) {
    List<dynamic> raw;
    if (data is List) {
      raw = data;
    } else if (data is Map) {
      raw = (data['data'] ?? data['steps'] ?? data['items'] ?? []) as List;
    } else {
      return const [];
    }
    return raw
        .whereType<Map<String, dynamic>>()
        .map(AgencyDeliveryStep.fromJson)
        .toList();
  }
}

/// View returned by GET /deliveries/my-packages — package-centric (groupes
/// par colis au lieu de par étape).
class TransporterPackage {
  const TransporterPackage({
    required this.packageId,
    required this.packageCode,
    required this.packageStatus,
    this.packageWeightGrams,
    this.packageHeightCm,
    this.packageWidthCm,
    required this.deliveryId,
    this.deliveryStatus,
    this.currentStepId,
    this.currentStepStatus,
    this.currentStepDescription,
    this.relayPointId,
    this.relayPointName,
    this.relayPointCity,
    this.estimatedEnd,
  });

  final String packageId;
  final String packageCode;
  final String packageStatus;
  final int? packageWeightGrams;
  final int? packageHeightCm;
  final int? packageWidthCm;

  final String deliveryId;
  final String? deliveryStatus;

  final String? currentStepId;
  final String? currentStepStatus;
  final String? currentStepDescription;

  final String? relayPointId;
  final String? relayPointName;
  final String? relayPointCity;

  final DateTime? estimatedEnd;

  factory TransporterPackage.fromJson(Map<String, dynamic> json) {
    String str(List<String> keys) {
      for (final k in keys) {
        if (json.containsKey(k) && json[k] != null) return json[k].toString();
      }
      return '';
    }

    String? nullable(List<String> keys) {
      for (final k in keys) {
        if (json.containsKey(k) && json[k] != null) return json[k].toString();
      }
      return null;
    }

    int? intVal(List<String> keys) {
      for (final k in keys) {
        if (!json.containsKey(k) || json[k] == null) continue;
        final v = json[k];
        if (v is int) return v;
        if (v is double) return v.toInt();
        if (v is String) return int.tryParse(v);
      }
      return null;
    }

    DateTime? dt(List<String> keys) {
      for (final k in keys) {
        if (!json.containsKey(k) || json[k] == null) continue;
        return DateTime.tryParse(json[k].toString());
      }
      return null;
    }

    // Nested currentStep object
    String? currentStepId;
    String? currentStepStatus;
    String? currentStepDescription;
    final stepRaw = json['currentStep'];
    if (stepRaw is Map<String, dynamic>) {
      currentStepId = stepRaw['id']?.toString() ?? stepRaw['stepId']?.toString();
      currentStepStatus = stepRaw['status']?.toString() ?? stepRaw['stepStatus']?.toString();
      currentStepDescription = stepRaw['description']?.toString();
    } else {
      currentStepId = nullable(['currentStepId', 'stepId']);
      currentStepStatus = nullable(['currentStepStatus', 'stepStatus']);
      currentStepDescription = nullable(['currentStepDescription', 'stepDescription']);
    }

    return TransporterPackage(
      packageId: str(['packageId', 'id']),
      packageCode: str(['packageCode', 'code', 'trackingCode']),
      packageStatus: str(['packageStatus', 'status']),
      packageWeightGrams: intVal(['packageWeightGrams', 'weightGrams']),
      packageHeightCm: intVal(['packageHeightCm', 'heightCm']),
      packageWidthCm: intVal(['packageWidthCm', 'widthCm']),
      deliveryId: str(['deliveryId']),
      deliveryStatus: nullable(['deliveryStatus']),
      currentStepId: currentStepId,
      currentStepStatus: currentStepStatus,
      currentStepDescription: currentStepDescription,
      relayPointId: nullable(['relayPointId']),
      relayPointName: nullable(['relayPointName']),
      relayPointCity: nullable(['relayPointCity']),
      estimatedEnd: dt(['estimatedEnd', 'deliveryEstimatedEnd', 'estimatedArrival']),
    );
  }

  static List<TransporterPackage> parseList(dynamic data) {
    List<dynamic> raw;
    if (data is List) {
      raw = data;
    } else if (data is Map) {
      raw = (data['data'] ?? data['packages'] ?? data['items'] ?? []) as List;
    } else {
      return const [];
    }
    return raw
        .whereType<Map<String, dynamic>>()
        .map(TransporterPackage.fromJson)
        .toList();
  }
}
