// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'delivery.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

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
