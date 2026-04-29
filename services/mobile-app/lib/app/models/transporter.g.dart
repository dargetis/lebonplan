// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'transporter.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

Transporter _$TransporterFromJson(Map<String, dynamic> json) => Transporter(
  id: Transporter._stringFromDynamic(json['id']),
  representantId: Transporter._stringFromDynamic(json['representantId']),
  name: json['name'] as String,
  type: json['type'] as String,
  capacityWeightGrams: (json['capacityWeightGrams'] as num?)?.toInt() ?? 0,
  capacityHeightCm: Transporter._intFromDynamic(json['capacityHeightCm']),
  capacityWidthCm: Transporter._intFromDynamic(json['capacityWidthCm']),
  zones: json['zones'] as String?,
  phoneNumber: json['phoneNumber'] as String?,
  email: json['email'] as String?,
  licenseNumber: json['licenseNumber'] as String?,
  vehicleInfo: json['vehicleInfo'] as String?,
  status: json['status'] as String?,
  currentLocation: json['currentLocation'] as String?,
  isAvailable: json['isAvailable'] as bool?,
  createdAt: json['createdAt'] == null
      ? null
      : DateTime.parse(json['createdAt'] as String),
  updatedAt: json['updatedAt'] == null
      ? null
      : DateTime.parse(json['updatedAt'] as String),
);

Map<String, dynamic> _$TransporterToJson(Transporter instance) =>
    <String, dynamic>{
      'id': instance.id,
      'representantId': instance.representantId,
      'name': instance.name,
      'type': instance.type,
      'capacityWeightGrams': instance.capacityWeightGrams,
      'capacityHeightCm': instance.capacityHeightCm,
      'capacityWidthCm': instance.capacityWidthCm,
      'zones': instance.zones,
      'phoneNumber': instance.phoneNumber,
      'email': instance.email,
      'licenseNumber': instance.licenseNumber,
      'vehicleInfo': instance.vehicleInfo,
      'status': instance.status,
      'currentLocation': instance.currentLocation,
      'isAvailable': instance.isAvailable,
      'createdAt': instance.createdAt?.toIso8601String(),
      'updatedAt': instance.updatedAt?.toIso8601String(),
    };

Map<String, dynamic> _$CreateTransporterRequestToJson(
  CreateTransporterRequest instance,
) => <String, dynamic>{
  'representantId': instance.representantId,
  'name': instance.name,
  'type': instance.type,
  'capacityWeightGrams': instance.capacityWeightGrams,
  'capacityHeightCm': instance.capacityHeightCm,
  'capacityWidthCm': instance.capacityWidthCm,
  'zones': instance.zones,
  'phoneNumber': instance.phoneNumber,
  'email': instance.email,
  'licenseNumber': instance.licenseNumber,
  'vehicleInfo': instance.vehicleInfo,
};
