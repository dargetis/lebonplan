import 'package:json_annotation/json_annotation.dart';
import 'logistics_statuses.dart';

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
    this.status = RelayPointStatus.active,
    this.kycStatus,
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
  @JsonKey(fromJson: _requiredIntFromDynamic, defaultValue: 0)
  final int capacityWeightGrams;
  @JsonKey(fromJson: _requiredIntFromDynamic, defaultValue: 0)
  final int capacityHeightCm;
  @JsonKey(fromJson: _requiredIntFromDynamic, defaultValue: 0)
  final int capacityWidthCm;
  final String? contactPerson;
  final String? contactPhone;
  final String? contactEmail;
  @JsonKey(defaultValue: RelayPointStatus.active)
  final String status;
  final String? kycStatus;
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

  static int? _intFromDynamic(dynamic value) {
    if (value == null) return null;
    if (value is int) return value;
    if (value is double) return value.toInt();
    if (value is String) return int.tryParse(value);
    return null;
  }

  static int _requiredIntFromDynamic(dynamic value) {
    return _intFromDynamic(value) ?? 0;
  }
}

/// Pour la création via agence (nécessite representantId)
@JsonSerializable(includeIfNull: false)
class CreateRelayPointRequest {
  const CreateRelayPointRequest({
    required this.representantId,
    required this.name,
    required this.address,
    required this.city,
    required this.latitude,
    required this.longitude,
    required this.capacityWeightGrams,
    required this.capacityHeightCm,
    required this.capacityWidthCm,
    this.contactPerson,
    required this.contactPhone,
    this.contactEmail,
    this.openingHours,
    this.specialInstructions,
  });

  final String representantId;
  final String name;
  final String address;
  final String city;
  @JsonKey(toJson: _doubleToString)
  final double latitude;
  @JsonKey(toJson: _doubleToString)
  final double longitude;
  final int capacityWeightGrams;
  final int capacityHeightCm;
  final int capacityWidthCm;
  final String? contactPerson;
  final String contactPhone;
  final String? contactEmail;
  final String? openingHours;
  final String? specialInstructions;

  Map<String, dynamic> toJson() => _$CreateRelayPointRequestToJson(this);
}

/// Pour PUT /relay-points/{id} et PUT /agencies/{id}/relay-points/{relayPointId}.
///
/// Tous les champs sont optionnels — seuls ceux explicitement définis sont
/// envoyés au backend (via [toJson]). Le statut est restreint aux valeurs
/// éditables (`active`, `maintenance`, `full`) — `inactive` est géré par
/// l'agence/admin et n'est pas modifiable côté représentant.
class UpdateRelayPointRequest {
  const UpdateRelayPointRequest({
    this.representantId,
    this.name,
    this.address,
    this.city,
    this.latitude,
    this.longitude,
    this.capacityWeightGrams,
    this.capacityHeightCm,
    this.capacityWidthCm,
    this.contactPerson,
    this.contactPhone,
    this.contactEmail,
    this.status,
    this.openingHours,
    this.specialInstructions,
  });

  final String? representantId;
  final String? name;
  final String? address;
  final String? city;
  final double? latitude;
  final double? longitude;
  final int? capacityWeightGrams;
  final int? capacityHeightCm;
  final int? capacityWidthCm;
  final String? contactPerson;
  final String? contactPhone;
  final String? contactEmail;
  final String? status;
  final String? openingHours;
  final String? specialInstructions;

  bool get isEmpty =>
      representantId == null &&
      name == null &&
      address == null &&
      city == null &&
      latitude == null &&
      longitude == null &&
      capacityWeightGrams == null &&
      capacityHeightCm == null &&
      capacityWidthCm == null &&
      contactPerson == null &&
      contactPhone == null &&
      contactEmail == null &&
      status == null &&
      openingHours == null &&
      specialInstructions == null;

  Map<String, dynamic> toJson() {
    final map = <String, dynamic>{};
    if (representantId != null) map['representantId'] = representantId;
    if (name != null) map['name'] = name;
    if (address != null) map['address'] = address;
    if (city != null) map['city'] = city;
    if (latitude != null) map['latitude'] = latitude.toString();
    if (longitude != null) map['longitude'] = longitude.toString();
    if (capacityWeightGrams != null) {
      map['capacityWeightGrams'] = capacityWeightGrams;
    }
    if (capacityHeightCm != null) map['capacityHeightCm'] = capacityHeightCm;
    if (capacityWidthCm != null) map['capacityWidthCm'] = capacityWidthCm;
    if (contactPerson != null) map['contactPerson'] = contactPerson;
    if (contactPhone != null) map['contactPhone'] = contactPhone;
    if (contactEmail != null) map['contactEmail'] = contactEmail;
    if (status != null && RelayPointStatus.editableValues.contains(status)) {
      map['status'] = status;
    }
    if (openingHours != null) map['openingHours'] = openingHours;
    if (specialInstructions != null) {
      map['specialInstructions'] = specialInstructions;
    }
    return map;
  }
}

/// Pour POST /relay-points/become (pas de representantId, déduit du JWT)
class BecomeRelayPointRequest {
  const BecomeRelayPointRequest({
    required this.name,
    required this.address,
    required this.city,
    required this.latitude,
    required this.longitude,
    required this.capacityWeightGrams,
    required this.capacityHeightCm,
    required this.capacityWidthCm,
    this.contactPerson,
    required this.contactPhone,
    this.contactEmail,
    this.openingHours,
    this.specialInstructions,
  });

  final String name;
  final String address;
  final String city;
  final double latitude;
  final double longitude;
  final int capacityWeightGrams;
  final int capacityHeightCm;
  final int capacityWidthCm;
  final String? contactPerson;
  final String contactPhone;
  final String? contactEmail;
  final String? openingHours;
  final String? specialInstructions;

  Map<String, dynamic> toJson() {
    final map = <String, dynamic>{
      'name': name,
      'address': address,
      'city': city,
      'latitude': latitude.toString(),
      'longitude': longitude.toString(),
      'capacityWeightGrams': capacityWeightGrams,
      'capacityHeightCm': capacityHeightCm,
      'capacityWidthCm': capacityWidthCm,
      'contactPhone': contactPhone,
    };
    if (contactPerson != null) map['contactPerson'] = contactPerson;
    if (contactEmail != null) map['contactEmail'] = contactEmail;
    if (openingHours != null) map['openingHours'] = openingHours;
    if (specialInstructions != null) map['specialInstructions'] = specialInstructions;
    return map;
  }
}

String _doubleToString(double value) => value.toString();
