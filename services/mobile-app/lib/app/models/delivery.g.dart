// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'delivery.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DeliveryStep _$DeliveryStepFromJson(Map<String, dynamic> json) => DeliveryStep(
  stepId: json['stepId']?.toString() ?? '',
  stepStatus: json['stepStatus']?.toString() ?? '',
  stepDescription: json['stepDescription'] as String?,
  stepStartedAt: json['stepStartedAt'] == null
      ? null
      : DateTime.parse(json['stepStartedAt'] as String),
  stepCompletedAt: json['stepCompletedAt'] == null
      ? null
      : DateTime.parse(json['stepCompletedAt'] as String),
  stepHandlerType: json['stepHandlerType'] as String?,
  stepRecipientType: json['stepRecipientType'] as String?,
  packageId: json['packageId']?.toString() ?? '',
  packageCode: json['packageCode']?.toString() ?? '',
  packageStatus: json['packageStatus']?.toString() ?? '',
  packageWeightGrams: (json['packageWeightGrams'] as num?)?.toInt(),
  packageHeightCm: (json['packageHeightCm'] as num?)?.toInt(),
  packageWidthCm: (json['packageWidthCm'] as num?)?.toInt(),
  deliveryId: json['deliveryId']?.toString(),
  deliveryStatus: json['deliveryStatus']?.toString(),
  deliveryEstimatedEnd: json['deliveryEstimatedEnd'] == null
      ? null
      : DateTime.parse(json['deliveryEstimatedEnd'] as String),
  relayPointId: json['relayPointId']?.toString(),
  relayPointName: json['relayPointName']?.toString(),
  relayPointCity: json['relayPointCity']?.toString(),
);

Map<String, dynamic> _$DeliveryStepToJson(DeliveryStep instance) =>
    <String, dynamic>{
      'stepId': instance.stepId,
      'stepStatus': instance.stepStatus,
      'stepDescription': instance.stepDescription,
      'stepStartedAt': instance.stepStartedAt?.toIso8601String(),
      'stepCompletedAt': instance.stepCompletedAt?.toIso8601String(),
      'stepHandlerType': instance.stepHandlerType,
      'stepRecipientType': instance.stepRecipientType,
      'packageId': instance.packageId,
      'packageCode': instance.packageCode,
      'packageStatus': instance.packageStatus,
      'packageWeightGrams': instance.packageWeightGrams,
      'packageHeightCm': instance.packageHeightCm,
      'packageWidthCm': instance.packageWidthCm,
      'deliveryId': instance.deliveryId,
      'deliveryStatus': instance.deliveryStatus,
      'deliveryEstimatedEnd': instance.deliveryEstimatedEnd?.toIso8601String(),
      'relayPointId': instance.relayPointId,
      'relayPointName': instance.relayPointName,
      'relayPointCity': instance.relayPointCity,
    };

PackageAtRelayPoint _$PackageAtRelayPointFromJson(Map<String, dynamic> json) =>
    PackageAtRelayPoint(
      packageId: json['packageId']?.toString() ?? '',
      packageCode: json['packageCode']?.toString() ?? '',
      packageStatus: json['packageStatus']?.toString() ?? '',
      packageDescription: json['packageDescription'] as String?,
      packageWeightGrams: (json['packageWeightGrams'] as num?)?.toInt(),
      packageHeightCm: (json['packageHeightCm'] as num?)?.toInt(),
      packageWidthCm: (json['packageWidthCm'] as num?)?.toInt(),
      stepId: json['stepId']?.toString() ?? '',
      stepStatus: json['stepStatus']?.toString() ?? '',
      stepDescription: json['stepDescription'] as String?,
      stepStartedAt: json['stepStartedAt'] == null
          ? null
          : DateTime.parse(json['stepStartedAt'] as String),
      stepCompletedAt: json['stepCompletedAt'] == null
          ? null
          : DateTime.parse(json['stepCompletedAt'] as String),
      stepHandlerType: json['stepHandlerType'] as String?,
      stepRecipientType: json['stepRecipientType'] as String?,
      deliveryId: json['deliveryId'] as String?,
      deliveryStatus: json['deliveryStatus'] as String?,
      deliveryEstimatedEnd: json['deliveryEstimatedEnd'] == null
          ? null
          : DateTime.parse(json['deliveryEstimatedEnd'] as String),
    );

Map<String, dynamic> _$PackageAtRelayPointToJson(
  PackageAtRelayPoint instance,
) => <String, dynamic>{
  'packageId': instance.packageId,
  'packageCode': instance.packageCode,
  'packageStatus': instance.packageStatus,
  'packageDescription': instance.packageDescription,
  'packageWeightGrams': instance.packageWeightGrams,
  'packageHeightCm': instance.packageHeightCm,
  'packageWidthCm': instance.packageWidthCm,
  'stepId': instance.stepId,
  'stepStatus': instance.stepStatus,
  'stepDescription': instance.stepDescription,
  'stepStartedAt': instance.stepStartedAt?.toIso8601String(),
  'stepCompletedAt': instance.stepCompletedAt?.toIso8601String(),
  'stepHandlerType': instance.stepHandlerType,
  'stepRecipientType': instance.stepRecipientType,
  'deliveryId': instance.deliveryId,
  'deliveryStatus': instance.deliveryStatus,
  'deliveryEstimatedEnd': instance.deliveryEstimatedEnd?.toIso8601String(),
};
