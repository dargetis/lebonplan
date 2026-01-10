import 'package:json_annotation/json_annotation.dart';

part 'scan.g.dart';

@JsonSerializable(createFactory: false)
class ScanQRCodeRequest {
  const ScanQRCodeRequest({
    required this.qrCode,
    this.location,
  });

  final String qrCode;
  final String? location;

  Map<String, dynamic> toJson() => _$ScanQRCodeRequestToJson(this);
}

@JsonSerializable()
class ScanQRCodeResponse {
  const ScanQRCodeResponse({
    required this.success,
    required this.packageId,
    required this.trackingCode,
    this.currentStep,
    this.nextStep,
    this.message,
  });

  final bool success;
  final String packageId;
  final String trackingCode;
  final ScanStep? currentStep;
  final ScanStep? nextStep;
  final String? message;

  factory ScanQRCodeResponse.fromJson(Map<String, dynamic> json) =>
      _$ScanQRCodeResponseFromJson(json);
  Map<String, dynamic> toJson() => _$ScanQRCodeResponseToJson(this);
}

@JsonSerializable()
class ScanStep {
  const ScanStep({
    required this.id,
    this.description,
    this.status,
    this.handlerType,
    this.recipientType,
  });

  final String id;
  final String? description;
  final String? status;
  final String? handlerType;
  final String? recipientType;

  factory ScanStep.fromJson(Map<String, dynamic> json) => _$ScanStepFromJson(json);
  Map<String, dynamic> toJson() => _$ScanStepToJson(this);
}

