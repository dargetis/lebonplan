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
    this.capacityWeightGrams = 0,
    this.capacityHeightCm = 0,
    this.capacityWidthCm = 0,
    this.contactPerson,
    this.contactPhone,
    this.contactEmail,
    this.status = 'active',
    this.openingHours,
    this.specialInstructions,
    this.createdAt,
    this.updatedAt,
  });

  @JsonKey(fromJson: _stringFromDynamic)
  final String id;
  @JsonKey(fromJson: _stringFromDynamic)
  final String representantId;
  final String name;
  final String address;
  final String? city;
  @JsonKey(fromJson: _doubleFromDynamic)
  final double? latitude;
  @JsonKey(fromJson: _doubleFromDynamic)
  final double? longitude;
  @JsonKey(defaultValue: 0)
  final int capacityWeightGrams;
  @JsonKey(defaultValue: 0)
  final int capacityHeightCm;
  @JsonKey(defaultValue: 0)
  final int capacityWidthCm;
  final String? contactPerson;
  final String? contactPhone;
  final String? contactEmail;
  @JsonKey(defaultValue: 'active')
  final String status;
  final String? openingHours;
  final String? specialInstructions;
  final DateTime? createdAt;
  final DateTime? updatedAt;

  factory RelayPoint.fromJson(Map<String, dynamic> json) => _$RelayPointFromJson(json);
  Map<String, dynamic> toJson() => _$RelayPointToJson(this);
  
  static String _stringFromDynamic(dynamic value) => value?.toString() ?? '';
  static double? _doubleFromDynamic(dynamic value) {
    if (value == null) return null;
    if (value is double) return value;
    if (value is int) return value.toDouble();
    if (value is String) return double.tryParse(value);
    return null;
  }
}

/// Pour la création via agence (nécessite representantId)
@JsonSerializable()
class CreateRelayPointRequest {
  const CreateRelayPointRequest({
    required this.representantId,
    required this.name,
    required this.address,
    required this.city,
    this.latitude,
    this.longitude,
    required this.capacityWeightGrams,
    required this.capacityHeightCm,
    required this.capacityWidthCm,
    this.contactPerson,
    this.contactPhone,
    this.contactEmail,
    this.openingHours,
    this.specialInstructions,
  });

  final String representantId;
  final String name;
  final String address;
  final String city;
  final double? latitude;
  final double? longitude;
  final int capacityWeightGrams;
  final int capacityHeightCm;
  final int capacityWidthCm;
  final String? contactPerson;
  final String? contactPhone;
  final String? contactEmail;
  final String? openingHours;
  final String? specialInstructions;

  Map<String, dynamic> toJson() => _$CreateRelayPointRequestToJson(this);
}

/// Pour POST /relay-points/become (pas de representantId, déduit du JWT)
class BecomeRelayPointRequest {
  const BecomeRelayPointRequest({
    required this.name,
    required this.address,
    required this.city,
    this.latitude,
    this.longitude,
    required this.capacityWeightGrams,
    required this.capacityHeightCm,
    required this.capacityWidthCm,
    this.contactPerson,
    this.contactPhone,
    this.contactEmail,
    this.openingHours,
    this.specialInstructions,
  });

  final String name;
  final String address;
  final String city;
  final double? latitude;
  final double? longitude;
  final int capacityWeightGrams;
  final int capacityHeightCm;
  final int capacityWidthCm;
  final String? contactPerson;
  final String? contactPhone;
  final String? contactEmail;
  final String? openingHours;
  final String? specialInstructions;

  Map<String, dynamic> toJson() {
    final map = <String, dynamic>{
      'name': name,
      'address': address,
      'city': city,
      'capacityWeightGrams': capacityWeightGrams,
      'capacityHeightCm': capacityHeightCm,
      'capacityWidthCm': capacityWidthCm,
    };
    if (latitude != null) map['latitude'] = latitude.toString();
    if (longitude != null) map['longitude'] = longitude.toString();
    if (contactPerson != null) map['contactPerson'] = contactPerson;
    if (contactPhone != null) map['contactPhone'] = contactPhone;
    if (contactEmail != null) map['contactEmail'] = contactEmail;
    if (openingHours != null) map['openingHours'] = openingHours;
    if (specialInstructions != null) map['specialInstructions'] = specialInstructions;
    return map;
  }
}
