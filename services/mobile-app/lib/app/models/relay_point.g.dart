// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'relay_point.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

RelayPoint _$RelayPointFromJson(Map<String, dynamic> json) => RelayPoint(
  id: RelayPoint._stringFromDynamic(json['id']),
  representantId: RelayPoint._stringFromDynamic(json['representantId']),
  name: json['name'] as String,
  address: json['address'] as String,
  city: json['city'] as String?,
  latitude: RelayPoint._doubleFromDynamic(json['latitude']),
  longitude: RelayPoint._doubleFromDynamic(json['longitude']),
  capacityWeightGrams: json['capacityWeightGrams'] == null
      ? 0
      : RelayPoint._requiredIntFromDynamic(json['capacityWeightGrams']),
  capacityHeightCm: json['capacityHeightCm'] == null
      ? 0
      : RelayPoint._requiredIntFromDynamic(json['capacityHeightCm']),
  capacityWidthCm: json['capacityWidthCm'] == null
      ? 0
      : RelayPoint._requiredIntFromDynamic(json['capacityWidthCm']),
  contactPerson: json['contactPerson'] as String?,
  contactPhone: json['contactPhone'] as String?,
  contactEmail: json['contactEmail'] as String?,
  status: json['status'] as String? ?? 'active',
  kycStatus: json['kycStatus'] as String?,
  openingHours: json['openingHours'] as String?,
  specialInstructions: json['specialInstructions'] as String?,
  createdAt: json['createdAt'] == null
      ? null
      : DateTime.parse(json['createdAt'] as String),
  updatedAt: json['updatedAt'] == null
      ? null
      : DateTime.parse(json['updatedAt'] as String),
);

Map<String, dynamic> _$RelayPointToJson(RelayPoint instance) =>
    <String, dynamic>{
      'id': instance.id,
      'representantId': instance.representantId,
      'name': instance.name,
      'address': instance.address,
      'city': instance.city,
      'latitude': instance.latitude,
      'longitude': instance.longitude,
      'capacityWeightGrams': instance.capacityWeightGrams,
      'capacityHeightCm': instance.capacityHeightCm,
      'capacityWidthCm': instance.capacityWidthCm,
      'contactPerson': instance.contactPerson,
      'contactPhone': instance.contactPhone,
      'contactEmail': instance.contactEmail,
      'status': instance.status,
      'kycStatus': instance.kycStatus,
      'openingHours': instance.openingHours,
      'specialInstructions': instance.specialInstructions,
      'createdAt': instance.createdAt?.toIso8601String(),
      'updatedAt': instance.updatedAt?.toIso8601String(),
    };

CreateRelayPointRequest _$CreateRelayPointRequestFromJson(
  Map<String, dynamic> json,
) => CreateRelayPointRequest(
  representantId: json['representantId'] as String,
  name: json['name'] as String,
  address: json['address'] as String,
  city: json['city'] as String,
  latitude: (json['latitude'] as num).toDouble(),
  longitude: (json['longitude'] as num).toDouble(),
  capacityWeightGrams: (json['capacityWeightGrams'] as num).toInt(),
  capacityHeightCm: (json['capacityHeightCm'] as num).toInt(),
  capacityWidthCm: (json['capacityWidthCm'] as num).toInt(),
  contactPerson: json['contactPerson'] as String?,
  contactPhone: json['contactPhone'] as String,
  contactEmail: json['contactEmail'] as String?,
  openingHours: json['openingHours'] as String?,
  specialInstructions: json['specialInstructions'] as String?,
);

Map<String, dynamic> _$CreateRelayPointRequestToJson(
  CreateRelayPointRequest instance,
) => <String, dynamic>{
  'representantId': instance.representantId,
  'name': instance.name,
  'address': instance.address,
  'city': instance.city,
  'latitude': _doubleToString(instance.latitude),
  'longitude': _doubleToString(instance.longitude),
  'capacityWeightGrams': instance.capacityWeightGrams,
  'capacityHeightCm': instance.capacityHeightCm,
  'capacityWidthCm': instance.capacityWidthCm,
  if (instance.contactPerson case final value?) 'contactPerson': value,
  'contactPhone': instance.contactPhone,
  if (instance.contactEmail case final value?) 'contactEmail': value,
  if (instance.openingHours case final value?) 'openingHours': value,
  if (instance.specialInstructions case final value?)
    'specialInstructions': value,
};
