import 'package:json_annotation/json_annotation.dart';

part 'transporter.g.dart';

@JsonSerializable()
class Transporter {
  const Transporter({
    required this.id,
    required this.representantId,
    required this.name,
    required this.type,
    this.capacityWeightGrams = 0,
    this.capacityHeightCm,
    this.capacityWidthCm,
    this.zones,
    this.phoneNumber,
    this.email,
    this.licenseNumber,
    this.vehicleInfo,
    this.status,
    this.currentLocation,
    this.isAvailable,
    this.createdAt,
    this.updatedAt,
  });

  @JsonKey(fromJson: _stringFromDynamic)
  final String id;
  @JsonKey(fromJson: _stringFromDynamic)
  final String representantId;
  final String name;
  final String type;
  @JsonKey(defaultValue: 0)
  final int capacityWeightGrams;
  @JsonKey(fromJson: _intFromDynamic)
  final int? capacityHeightCm;
  @JsonKey(fromJson: _intFromDynamic)
  final int? capacityWidthCm;
  final String? zones;
  final String? phoneNumber;
  final String? email;
  final String? licenseNumber;
  final String? vehicleInfo;
  final String? status;
  final String? currentLocation;
  final bool? isAvailable;
  final DateTime? createdAt;
  final DateTime? updatedAt;

  factory Transporter.fromJson(Map<String, dynamic> json) => _$TransporterFromJson(json);
  Map<String, dynamic> toJson() => _$TransporterToJson(this);

  static String _stringFromDynamic(dynamic value) => value?.toString() ?? '';
  static int? _intFromDynamic(dynamic value) {
    if (value == null) return null;
    if (value is int) return value;
    if (value is double) return value.toInt();
    if (value is String) return int.tryParse(value);
    return null;
  }
}

/// Pour la création via agence (nécessite representantId)
@JsonSerializable()
class CreateTransporterRequest {
  const CreateTransporterRequest({
    required this.representantId,
    required this.name,
    required this.type,
    required this.capacityWeightGrams,
    required this.capacityHeightCm,
    required this.capacityWidthCm,
    required this.zones,
    this.phoneNumber,
    this.email,
    this.licenseNumber,
    this.vehicleInfo,
  });

  final String representantId;
  final String name;
  final String type;
  final int capacityWeightGrams;
  final int capacityHeightCm;
  final int capacityWidthCm;
  final String zones;
  final String? phoneNumber;
  final String? email;
  final String? licenseNumber;
  final String? vehicleInfo;

  Map<String, dynamic> toJson() => _$CreateTransporterRequestToJson(this);
}

/// Pour POST /transporters/become (pas de representantId, déduit du JWT)
class BecomeTransporterRequest {
  const BecomeTransporterRequest({
    required this.name,
    required this.type,
    required this.capacityWeightGrams,
    required this.capacityHeightCm,
    required this.capacityWidthCm,
    required this.zones,
    this.phoneNumber,
    this.email,
    this.licenseNumber,
    this.vehicleInfo,
  });

  final String name;
  final String type;
  final int capacityWeightGrams;
  final int capacityHeightCm;
  final int capacityWidthCm;
  final String zones;
  final String? phoneNumber;
  final String? email;
  final String? licenseNumber;
  final String? vehicleInfo;

  Map<String, dynamic> toJson() {
    final map = <String, dynamic>{
      'name': name,
      'type': type,
      'capacityWeightGrams': capacityWeightGrams,
      'capacityHeightCm': capacityHeightCm,
      'capacityWidthCm': capacityWidthCm,
      'zones': zones,
    };
    if (phoneNumber != null) map['phoneNumber'] = phoneNumber;
    if (email != null) map['email'] = email;
    if (licenseNumber != null) map['licenseNumber'] = licenseNumber;
    if (vehicleInfo != null) map['vehicleInfo'] = vehicleInfo;
    return map;
  }
}
