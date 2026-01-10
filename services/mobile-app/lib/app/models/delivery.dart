import 'package:json_annotation/json_annotation.dart';

part 'delivery.g.dart';

@JsonSerializable()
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

  factory DeliveryStep.fromJson(Map<String, dynamic> json) => _$DeliveryStepFromJson(json);
  Map<String, dynamic> toJson() => _$DeliveryStepToJson(this);
}

@JsonSerializable()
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

  factory PackageAtRelayPoint.fromJson(Map<String, dynamic> json) =>
      _$PackageAtRelayPointFromJson(json);
  Map<String, dynamic> toJson() => _$PackageAtRelayPointToJson(this);
}

