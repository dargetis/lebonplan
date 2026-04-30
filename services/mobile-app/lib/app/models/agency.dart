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
    this.logoUrl,
    this.city,
    this.licenseNumber,
    this.metadata,
    this.isActive = true,
    this.kycStatus,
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
  final String? logoUrl;
  final String? city;
  final String? licenseNumber;
  @JsonKey(fromJson: _mapFromDynamic)
  final Map<String, dynamic>? metadata;
  final bool isActive;
  final String? kycStatus;
  final DateTime? createdAt;
  final DateTime? updatedAt;

  factory Agency.fromJson(Map<String, dynamic> json) => _$AgencyFromJson(json);
  Map<String, dynamic> toJson() => _$AgencyToJson(this);
  
  static String _stringFromDynamic(dynamic value) => value?.toString() ?? '';
  static Map<String, dynamic>? _mapFromDynamic(dynamic value) {
    if (value is Map<String, dynamic>) {
      return value;
    }
    if (value is Map) {
      return value.map(
        (key, entryValue) => MapEntry(key.toString(), entryValue),
      );
    }
    return null;
  }
}

@JsonSerializable(includeIfNull: false)
class RegisterAgencyRequest {
  const RegisterAgencyRequest({
    required this.name,
    required this.phoneNumber,
    required this.email,
    required this.address,
    required this.city,
    required this.licenseNumber,
    this.description,
    this.metadata,
  });

  final String name;
  final String phoneNumber;
  final String email;
  final String address;
  final String city;
  final String licenseNumber;
  final String? description;
  final Map<String, dynamic>? metadata;

  Map<String, dynamic> toJson() => _$RegisterAgencyRequestToJson(this);
}

@JsonSerializable(includeIfNull: false)
class UpdateAgencyRequest {
  const UpdateAgencyRequest({
    this.name,
    this.description,
    this.address,
    this.phoneNumber,
    this.email,
    this.city,
    this.licenseNumber,
    this.metadata,
    this.isActive,
    this.kycStatus,
  });

  final String? name;
  final String? description;
  final String? address;
  final String? phoneNumber;
  final String? email;
  final String? city;
  final String? licenseNumber;
  final Map<String, dynamic>? metadata;
  final bool? isActive;
  final String? kycStatus;

  Map<String, dynamic> toJson() => _$UpdateAgencyRequestToJson(this);
}
