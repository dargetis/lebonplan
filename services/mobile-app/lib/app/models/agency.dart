import 'package:json_annotation/json_annotation.dart';

part 'agency.g.dart';

@JsonSerializable()
class Agency {
  const Agency({
    required this.id,
    required this.ownerId,
    required this.name,
    this.description,
    this.address,
    this.phoneNumber,
    this.email,
    this.website,
    this.logoUrl,
    this.city,
    this.licenseNumber,
    this.isActive = true,
    this.createdAt,
    this.updatedAt,
  });

  @JsonKey(fromJson: _stringFromDynamic)
  final String id;
  @JsonKey(fromJson: _stringFromDynamic)
  final String ownerId;
  final String name;
  final String? description;
  final String? address;
  final String? phoneNumber;
  final String? email;
  final String? website;
  final String? logoUrl;
  final String? city;
  final String? licenseNumber;
  final bool isActive;
  final DateTime? createdAt;
  final DateTime? updatedAt;

  factory Agency.fromJson(Map<String, dynamic> json) => _$AgencyFromJson(json);
  Map<String, dynamic> toJson() => _$AgencyToJson(this);
  
  static String _stringFromDynamic(dynamic value) => value?.toString() ?? '';
}

@JsonSerializable()
class RegisterAgencyRequest {
  const RegisterAgencyRequest({
    required this.name,
    this.description,
    this.address,
    this.phoneNumber,
    this.email,
    this.website,
  });

  final String name;
  final String? description;
  final String? address;
  final String? phoneNumber;
  final String? email;
  final String? website;

  Map<String, dynamic> toJson() => _$RegisterAgencyRequestToJson(this);
}

@JsonSerializable()
class UpdateAgencyRequest {
  const UpdateAgencyRequest({
    this.name,
    this.description,
    this.address,
    this.phoneNumber,
    this.email,
    this.website,
  });

  final String? name;
  final String? description;
  final String? address;
  final String? phoneNumber;
  final String? email;
  final String? website;

  Map<String, dynamic> toJson() => _$UpdateAgencyRequestToJson(this);
}
