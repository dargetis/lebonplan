// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'agency.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

Agency _$AgencyFromJson(Map<String, dynamic> json) => Agency(
  id: Agency._stringFromDynamic(json['id']),
  ownerId: Agency._stringFromDynamic(json['ownerId']),
  name: json['name'] as String,
  description: json['description'] as String?,
  address: json['address'] as String?,
  phoneNumber: json['phoneNumber'] as String?,
  email: json['email'] as String?,
  logoUrl: json['logoUrl'] as String?,
  city: json['city'] as String?,
  licenseNumber: json['licenseNumber'] as String?,
  metadata: Agency._mapFromDynamic(json['metadata']),
  isActive: json['isActive'] as bool? ?? true,
  kycStatus: json['kycStatus'] as String?,
  createdAt: json['createdAt'] == null
      ? null
      : DateTime.parse(json['createdAt'] as String),
  updatedAt: json['updatedAt'] == null
      ? null
      : DateTime.parse(json['updatedAt'] as String),
);

Map<String, dynamic> _$AgencyToJson(Agency instance) => <String, dynamic>{
  'id': instance.id,
  'ownerId': instance.ownerId,
  'name': instance.name,
  'description': instance.description,
  'address': instance.address,
  'phoneNumber': instance.phoneNumber,
  'email': instance.email,
  'logoUrl': instance.logoUrl,
  'city': instance.city,
  'licenseNumber': instance.licenseNumber,
  'metadata': instance.metadata,
  'isActive': instance.isActive,
  'kycStatus': instance.kycStatus,
  'createdAt': instance.createdAt?.toIso8601String(),
  'updatedAt': instance.updatedAt?.toIso8601String(),
};

RegisterAgencyRequest _$RegisterAgencyRequestFromJson(
  Map<String, dynamic> json,
) => RegisterAgencyRequest(
  name: json['name'] as String,
  phoneNumber: json['phoneNumber'] as String,
  email: json['email'] as String,
  address: json['address'] as String,
  city: json['city'] as String,
  licenseNumber: json['licenseNumber'] as String,
  description: json['description'] as String?,
  metadata: json['metadata'] as Map<String, dynamic>?,
);

Map<String, dynamic> _$RegisterAgencyRequestToJson(
  RegisterAgencyRequest instance,
) => <String, dynamic>{
  'name': instance.name,
  'phoneNumber': instance.phoneNumber,
  'email': instance.email,
  'address': instance.address,
  'city': instance.city,
  'licenseNumber': instance.licenseNumber,
  if (instance.description case final value?) 'description': value,
  if (instance.metadata case final value?) 'metadata': value,
};

UpdateAgencyRequest _$UpdateAgencyRequestFromJson(Map<String, dynamic> json) =>
    UpdateAgencyRequest(
      name: json['name'] as String?,
      description: json['description'] as String?,
      address: json['address'] as String?,
      phoneNumber: json['phoneNumber'] as String?,
      email: json['email'] as String?,
      city: json['city'] as String?,
      licenseNumber: json['licenseNumber'] as String?,
      metadata: json['metadata'] as Map<String, dynamic>?,
      isActive: json['isActive'] as bool?,
      kycStatus: json['kycStatus'] as String?,
    );

Map<String, dynamic> _$UpdateAgencyRequestToJson(
  UpdateAgencyRequest instance,
) => <String, dynamic>{
  if (instance.name case final value?) 'name': value,
  if (instance.description case final value?) 'description': value,
  if (instance.address case final value?) 'address': value,
  if (instance.phoneNumber case final value?) 'phoneNumber': value,
  if (instance.email case final value?) 'email': value,
  if (instance.city case final value?) 'city': value,
  if (instance.licenseNumber case final value?) 'licenseNumber': value,
  if (instance.metadata case final value?) 'metadata': value,
  if (instance.isActive case final value?) 'isActive': value,
  if (instance.kycStatus case final value?) 'kycStatus': value,
};
