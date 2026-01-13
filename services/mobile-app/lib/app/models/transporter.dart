import 'package:json_annotation/json_annotation.dart';

part 'transporter.g.dart';

@JsonSerializable()
class Transporter {
  const Transporter({
    required this.id,
    required this.representantId,
    required this.name,
    required this.type,
    this.capacityWeight = 0,
    this.capacityHeight,
    this.capacityWidth,
    this.zones,
    this.phoneNumber,
    this.email,
    this.licenseNumber,
    this.vehicleInfo,
    this.status,
    this.createdAt,
    this.updatedAt,
  });

  final String id;
  @JsonKey(fromJson: _stringFromDynamic)
  final String representantId;
  final String name;
  final String type;
  @JsonKey(defaultValue: 0)
  final int capacityWeight;
  final String? capacityHeight;
  final String? capacityWidth;
  final String? zones;
  final String? phoneNumber;
  final String? email;
  final String? licenseNumber;
  final String? vehicleInfo;
  final String? status;
  final DateTime? createdAt;
  final DateTime? updatedAt;

  factory Transporter.fromJson(Map<String, dynamic> json) => _$TransporterFromJson(json);
  Map<String, dynamic> toJson() => _$TransporterToJson(this);
  
  static String _stringFromDynamic(dynamic value) => value?.toString() ?? '';
}

@JsonSerializable()
class CreateTransporterRequest {
  const CreateTransporterRequest({
    required this.representantId,
    required this.name,
    required this.type,
    required this.capacityWeight,
    this.capacityHeight,
    this.capacityWidth,
    this.zones,
    this.phoneNumber,
    this.email,
    this.licenseNumber,
    this.vehicleInfo,
  });

  final String representantId;
  final String name;
  final String type;
  final int capacityWeight;
  final String? capacityHeight;
  final String? capacityWidth;
  final String? zones;
  final String? phoneNumber;
  final String? email;
  final String? licenseNumber;
  final String? vehicleInfo;

  Map<String, dynamic> toJson() => _$CreateTransporterRequestToJson(this);
}
