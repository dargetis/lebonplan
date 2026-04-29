// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'scan.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

Map<String, dynamic> _$ScanQRCodeRequestToJson(ScanQRCodeRequest instance) =>
    <String, dynamic>{'qrCode': instance.qrCode, 'location': instance.location};

ScanQRCodeResponse _$ScanQRCodeResponseFromJson(Map<String, dynamic> json) =>
    ScanQRCodeResponse(
      success: json['success'] == true,
      packageId: json['packageId']?.toString() ?? '',
      trackingCode: json['trackingCode']?.toString() ?? '',
      currentStep: json['currentStep'] is Map<String, dynamic>
          ? ScanStep.fromJson(json['currentStep'] as Map<String, dynamic>)
          : null,
      nextStep: json['nextStep'] is Map<String, dynamic>
          ? ScanStep.fromJson(json['nextStep'] as Map<String, dynamic>)
          : null,
      message: json['message']?.toString(),
    );

Map<String, dynamic> _$ScanQRCodeResponseToJson(ScanQRCodeResponse instance) =>
    <String, dynamic>{
      'success': instance.success,
      'packageId': instance.packageId,
      'trackingCode': instance.trackingCode,
      'currentStep': instance.currentStep,
      'nextStep': instance.nextStep,
      'message': instance.message,
    };

ScanStep _$ScanStepFromJson(Map<String, dynamic> json) => ScanStep(
  id: json['id']?.toString() ?? '',
  description: json['description'] as String?,
  status: json['status'] as String?,
  handlerType: json['handlerType'] as String?,
  recipientType: json['recipientType'] as String?,
);

Map<String, dynamic> _$ScanStepToJson(ScanStep instance) => <String, dynamic>{
  'id': instance.id,
  'description': instance.description,
  'status': instance.status,
  'handlerType': instance.handlerType,
  'recipientType': instance.recipientType,
};
