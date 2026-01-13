// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'transporter.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

Transporter _$TransporterFromJson(Map<String, dynamic> json) => Transporter(
  id: json['id'] as String,
  representantId: Transporter._stringFromDynamic(json['representantId']),
  name: json['name'] as String,
  type: json['type'] as String,
  capacityWeight: (json['capacityWeight'] as num?)?.toInt() ?? 0,
  capacityHeight: json['capacityHeight'] as String?,
  capacityWidth: json['capacityWidth'] as String?,
  zones: json['zones'] as String?,
  phoneNumber: json['phoneNumber'] as String?,
  email: json['email'] as String?,
  licenseNumber: json['licenseNumber'] as String?,
  vehicleInfo: json['vehicleInfo'] as String?,
  status: json['status'] as String?,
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
      'capacityWeight': instance.capacityWeight,
      'capacityHeight': instance.capacityHeight,
      'capacityWidth': instance.capacityWidth,
      'zones': instance.zones,
      'phoneNumber': instance.phoneNumber,
      'email': instance.email,
      'licenseNumber': instance.licenseNumber,
      'vehicleInfo': instance.vehicleInfo,
      'status': instance.status,
      'createdAt': instance.createdAt?.toIso8601String(),
      'updatedAt': instance.updatedAt?.toIso8601String(),
    };

CreateTransporterRequest _$CreateTransporterRequestFromJson(
  Map<String, dynamic> json,
) => CreateTransporterRequest(
  representantId: json['representantId'] as String,
  name: json['name'] as String,
  type: json['type'] as String,
  capacityWeight: (json['capacityWeight'] as num).toInt(),
  capacityHeight: json['capacityHeight'] as String?,
  capacityWidth: json['capacityWidth'] as String?,
  zones: json['zones'] as String?,
  phoneNumber: json['phoneNumber'] as String?,
  email: json['email'] as String?,
  licenseNumber: json['licenseNumber'] as String?,
  vehicleInfo: json['vehicleInfo'] as String?,
);

Map<String, dynamic> _$CreateTransporterRequestToJson(
  CreateTransporterRequest instance,
) => <String, dynamic>{
  'representantId': instance.representantId,
  'name': instance.name,
  'type': instance.type,
  'capacityWeight': instance.capacityWeight,
  'capacityHeight': instance.capacityHeight,
  'capacityWidth': instance.capacityWidth,
  'zones': instance.zones,
  'phoneNumber': instance.phoneNumber,
  'email': instance.email,
  'licenseNumber': instance.licenseNumber,
  'vehicleInfo': instance.vehicleInfo,
};
