import 'package:json_annotation/json_annotation.dart';

part 'relay_point.g.dart';

@JsonSerializable()
class RelayPoint {
  const RelayPoint({
    required this.id,
    required this.representantId,
    required this.name,
    required this.address,
    this.city,
    this.latitude,
    this.longitude,
    required this.capacityWeightGrams,
    required this.capacityHeightCm,
    required this.capacityWidthCm,
    this.contactPerson,
    this.contactPhone,
    this.contactEmail,
    required this.status,
    this.openingHours,
    this.specialInstructions,
    this.createdAt,
    this.updatedAt,
  });

  final String id;
  final String representantId;
  final String name;
  final String address;
  final String? city;
  final double? latitude;
  final double? longitude;
  final int capacityWeightGrams;
  final int capacityHeightCm;
  final int capacityWidthCm;
  final String? contactPerson;
  final String? contactPhone;
  final String? contactEmail;
  final String status;
  final String? openingHours;
  final String? specialInstructions;
  final DateTime? createdAt;
  final DateTime? updatedAt;

  factory RelayPoint.fromJson(Map<String, dynamic> json) => _$RelayPointFromJson(json);
  Map<String, dynamic> toJson() => _$RelayPointToJson(this);
}

@JsonSerializable(createFactory: false)
class CreateRelayPointRequest {
  const CreateRelayPointRequest({
    required this.representantId,
    required this.name,
    required this.address,
    this.city,
    this.latitude,
    this.longitude,
    required this.capacityWeightGrams,
    required this.capacityHeightCm,
    required this.capacityWidthCm,
    this.contactPerson,
    this.contactPhone,
    this.contactEmail,
    required this.status,
    this.openingHours,
    this.specialInstructions,
  });

  final String representantId;
  final String name;
  final String address;
  final String? city;
  final double? latitude;
  final double? longitude;
  final int capacityWeightGrams;
  final int capacityHeightCm;
  final int capacityWidthCm;
  final String? contactPerson;
  final String? contactPhone;
  final String? contactEmail;
  final String status;
  final String? openingHours;
  final String? specialInstructions;

  Map<String, dynamic> toJson() => _$CreateRelayPointRequestToJson(this);
}

