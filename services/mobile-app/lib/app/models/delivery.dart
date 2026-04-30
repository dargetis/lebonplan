import 'package:json_annotation/json_annotation.dart';

part 'delivery.g.dart';

@JsonSerializable(createFactory: false)
class DeliveryStep {
  const DeliveryStep({
    required this.stepId,
    required this.stepStatus,
    this.stepDescription,
    this.stepStartedAt,
    this.stepCompletedAt,
    this.stepHandlerType,
    this.stepRecipientType,
    required this.packageId,
    required this.packageCode,
    required this.packageStatus,
    this.packageWeightGrams,
    this.packageHeightCm,
    this.packageWidthCm,
    this.deliveryId,
    this.deliveryStatus,
    this.deliveryEstimatedEnd,
    this.relayPointId,
    this.relayPointName,
    this.relayPointCity,
  });

  final String stepId;
  final String stepStatus;
  final String? stepDescription;
  final DateTime? stepStartedAt;
  final DateTime? stepCompletedAt;
  final String? stepHandlerType;
  final String? stepRecipientType;
  final String packageId;
  final String packageCode;
  final String packageStatus;
  final int? packageWeightGrams;
  final int? packageHeightCm;
  final int? packageWidthCm;
  final String? deliveryId;
  final String? deliveryStatus;
  final DateTime? deliveryEstimatedEnd;
  final String? relayPointId;
  final String? relayPointName;
  final String? relayPointCity;

  factory DeliveryStep.fromJson(Map<String, dynamic> json) {
    return DeliveryStep(
      stepId: _readString(json, ['stepId', 'id']),
      stepStatus: _readString(json, ['stepStatus', 'status']),
      stepDescription: _readNullableString(json, ['stepDescription', 'description']),
      stepStartedAt: _readDateTime(json, ['stepStartedAt', 'startedAt']),
      stepCompletedAt: _readDateTime(json, ['stepCompletedAt', 'completedAt']),
      stepHandlerType: _readNullableString(json, ['stepHandlerType', 'handlerType']),
      stepRecipientType: _readNullableString(json, ['stepRecipientType', 'recipientType']),
      packageId: _readString(json, ['packageId']),
      packageCode: _readString(json, ['packageCode', 'trackingCode']),
      packageStatus: _readString(json, ['packageStatus']),
      packageWeightGrams: _readInt(json, ['packageWeightGrams']),
      packageHeightCm: _readInt(json, ['packageHeightCm']),
      packageWidthCm: _readInt(json, ['packageWidthCm']),
      deliveryId: _readNullableString(json, ['deliveryId']),
      deliveryStatus: _readNullableString(json, ['deliveryStatus', 'status']),
      deliveryEstimatedEnd: _readDateTime(json, ['deliveryEstimatedEnd', 'estimatedArrival']),
      relayPointId: _readNullableString(json, ['relayPointId']),
      relayPointName: _readNullableString(json, ['relayPointName']),
      relayPointCity: _readNullableString(json, ['relayPointCity']),
    );
  }
  Map<String, dynamic> toJson() => _$DeliveryStepToJson(this);
}

@JsonSerializable(createFactory: false)
class PackageAtRelayPoint {
  const PackageAtRelayPoint({
    required this.packageId,
    required this.packageCode,
    required this.packageStatus,
    this.packageDescription,
    this.packageWeightGrams,
    this.packageHeightCm,
    this.packageWidthCm,
    required this.stepId,
    required this.stepStatus,
    this.stepDescription,
    this.stepStartedAt,
    this.stepCompletedAt,
    this.stepHandlerType,
    this.stepRecipientType,
    this.deliveryId,
    this.deliveryStatus,
    this.deliveryEstimatedEnd,
  });

  final String packageId;
  final String packageCode;
  final String packageStatus;
  final String? packageDescription;
  final int? packageWeightGrams;
  final int? packageHeightCm;
  final int? packageWidthCm;
  final String stepId;
  final String stepStatus;
  final String? stepDescription;
  final DateTime? stepStartedAt;
  final DateTime? stepCompletedAt;
  final String? stepHandlerType;
  final String? stepRecipientType;
  final String? deliveryId;
  final String? deliveryStatus;
  final DateTime? deliveryEstimatedEnd;

  factory PackageAtRelayPoint.fromJson(Map<String, dynamic> json) {
    return PackageAtRelayPoint(
      packageId: _readString(json, ['packageId']),
      packageCode: _readString(json, ['packageCode', 'trackingCode']),
      packageStatus: _readString(json, ['packageStatus']),
      packageDescription: _readNullableString(json, ['packageDescription', 'description']),
      packageWeightGrams: _readInt(json, ['packageWeightGrams']),
      packageHeightCm: _readInt(json, ['packageHeightCm']),
      packageWidthCm: _readInt(json, ['packageWidthCm']),
      stepId: _readString(json, ['stepId', 'id']),
      stepStatus: _readString(json, ['stepStatus', 'status']),
      stepDescription: _readNullableString(json, ['stepDescription', 'description']),
      stepStartedAt: _readDateTime(json, ['stepStartedAt', 'startedAt']),
      stepCompletedAt: _readDateTime(json, ['stepCompletedAt', 'completedAt']),
      stepHandlerType: _readNullableString(json, ['stepHandlerType', 'handlerType']),
      stepRecipientType: _readNullableString(json, ['stepRecipientType', 'recipientType']),
      deliveryId: _readNullableString(json, ['deliveryId']),
      deliveryStatus: _readNullableString(json, ['deliveryStatus']),
      deliveryEstimatedEnd: _readDateTime(json, ['deliveryEstimatedEnd', 'estimatedArrival']),
    );
  }
  Map<String, dynamic> toJson() => _$PackageAtRelayPointToJson(this);
}

String _readString(Map<String, dynamic> json, List<String> keys) {
  return _readNullableString(json, keys) ?? '';
}

String? _readNullableString(Map<String, dynamic> json, List<String> keys) {
  for (final key in keys) {
    if (!json.containsKey(key)) continue;
    final value = json[key];
    if (value == null) return null;
    return value.toString();
  }
  return null;
}

int? _readInt(Map<String, dynamic> json, List<String> keys) {
  for (final key in keys) {
    if (!json.containsKey(key)) continue;
    final value = json[key];
    if (value == null) return null;
    if (value is int) return value;
    if (value is double) return value.toInt();
    if (value is String) return int.tryParse(value);
  }
  return null;
}

DateTime? _readDateTime(Map<String, dynamic> json, List<String> keys) {
  for (final key in keys) {
    if (!json.containsKey(key)) continue;
    final value = json[key];
    if (value == null) return null;
    if (value is DateTime) return value;
    return DateTime.tryParse(value.toString());
  }
  return null;
}
