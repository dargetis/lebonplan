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
    required this.isActive,
    this.createdAt,
    this.updatedAt,
  });

  final String id;
  final String ownerId;
  final String name;
  final String? description;
  final String? address;
  final String? phoneNumber;
  final String? email;
  final String? website;
  final String? logoUrl;
  final bool isActive;
  final DateTime? createdAt;
  final DateTime? updatedAt;

  factory Agency.fromJson(Map<String, dynamic> json) => _$AgencyFromJson(json);
  Map<String, dynamic> toJson() => _$AgencyToJson(this);
}

@JsonSerializable(createFactory: false)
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

@JsonSerializable(createFactory: false)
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

