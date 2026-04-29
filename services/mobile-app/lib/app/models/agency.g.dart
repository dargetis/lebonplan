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
  website: json['website'] as String?,
  logoUrl: json['logoUrl'] as String?,
  city: json['city'] as String?,
  licenseNumber: json['licenseNumber'] as String?,
  isActive: json['isActive'] as bool? ?? true,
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
  'website': instance.website,
  'logoUrl': instance.logoUrl,
  'city': instance.city,
  'licenseNumber': instance.licenseNumber,
  'isActive': instance.isActive,
  'createdAt': instance.createdAt?.toIso8601String(),
  'updatedAt': instance.updatedAt?.toIso8601String(),
};

RegisterAgencyRequest _$RegisterAgencyRequestFromJson(
  Map<String, dynamic> json,
) => RegisterAgencyRequest(
  name: json['name'] as String,
  description: json['description'] as String?,
  address: json['address'] as String?,
  phoneNumber: json['phoneNumber'] as String?,
  email: json['email'] as String?,
  website: json['website'] as String?,
);

Map<String, dynamic> _$RegisterAgencyRequestToJson(
  RegisterAgencyRequest instance,
) => <String, dynamic>{
  'name': instance.name,
  'description': instance.description,
  'address': instance.address,
  'phoneNumber': instance.phoneNumber,
  'email': instance.email,
  'website': instance.website,
};

UpdateAgencyRequest _$UpdateAgencyRequestFromJson(Map<String, dynamic> json) =>
    UpdateAgencyRequest(
      name: json['name'] as String?,
      description: json['description'] as String?,
      address: json['address'] as String?,
      phoneNumber: json['phoneNumber'] as String?,
      email: json['email'] as String?,
      website: json['website'] as String?,
    );

Map<String, dynamic> _$UpdateAgencyRequestToJson(
  UpdateAgencyRequest instance,
) => <String, dynamic>{
  'name': instance.name,
  'description': instance.description,
  'address': instance.address,
  'phoneNumber': instance.phoneNumber,
  'email': instance.email,
  'website': instance.website,
};
