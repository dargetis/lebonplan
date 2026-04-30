import 'package:json_annotation/json_annotation.dart';
import 'logistics_statuses.dart';

part 'transporter.g.dart';

@JsonSerializable()
class Transporter {
  const Transporter({
    required this.id,
    required this.representantId,
    required this.name,
    required this.type,
    this.capacityWeightGrams = 0,
    this.capacityHeightCm,
    this.capacityWidthCm,
    this.zones,
    this.phoneNumber,
    this.email,
    this.licenseNumber,
    this.vehicleInfo,
    this.status,
    this.currentLocation,
    this.isAvailable,
    this.kycStatus,
    this.createdAt,
    this.updatedAt,
  });

  @JsonKey(fromJson: _stringFromDynamic)
  final String id;
  @JsonKey(fromJson: _stringFromDynamic)
  final String representantId;
  final String name;
  final String type;
  @JsonKey(defaultValue: 0)
  final int capacityWeightGrams;
  @JsonKey(fromJson: _intFromDynamic)
  final int? capacityHeightCm;
  @JsonKey(fromJson: _intFromDynamic)
  final int? capacityWidthCm;
  @JsonKey(fromJson: _zonesFromDynamic, toJson: _zonesToJson)
  final List<String>? zones;
  final String? phoneNumber;
  final String? email;
  final String? licenseNumber;
  final String? vehicleInfo;
  final String? status;
  final String? currentLocation;
  final bool? isAvailable;
  final String? kycStatus;
  final DateTime? createdAt;
  final DateTime? updatedAt;

  factory Transporter.fromJson(Map<String, dynamic> json) => _$TransporterFromJson(json);
  Map<String, dynamic> toJson() => _$TransporterToJson(this);

  static String _stringFromDynamic(dynamic value) => value?.toString() ?? '';
  static int? _intFromDynamic(dynamic value) {
    if (value == null) return null;
    if (value is int) return value;
    if (value is double) return value.toInt();
    if (value is String) return int.tryParse(value);
    return null;
  }

  static List<String>? _zonesFromDynamic(dynamic value) {
    if (value == null) return null;
    if (value is List) {
      final zones = value
          .map((entry) => entry?.toString().trim() ?? '')
          .where((entry) => entry.isNotEmpty)
          .toList(growable: false);
      return zones.isEmpty ? null : zones;
    }
    if (value is String) {
      final zones = parseTransporterZonesInput(value);
      return zones.isEmpty ? null : zones;
    }
    return null;
  }

  static List<String>? _zonesToJson(List<String>? zones) => zones;
}

/// Pour la création via agence (nécessite representantId)
@JsonSerializable(includeIfNull: false)
class CreateTransporterRequest {
  const CreateTransporterRequest({
    required this.representantId,
    required this.name,
    required this.type,
    required this.capacityWeightGrams,
    required this.capacityHeightCm,
    required this.capacityWidthCm,
    required this.zones,
    required this.phoneNumber,
    this.email,
    this.licenseNumber,
    this.vehicleInfo,
    this.status,
    this.currentLocation,
    this.isAvailable,
  });

  final String representantId;
  final String name;
  final String type;
  final int capacityWeightGrams;
  final int capacityHeightCm;
  final int capacityWidthCm;
  final List<String> zones;
  final String phoneNumber;
  final String? email;
  final String? licenseNumber;
  final String? vehicleInfo;
  final String? status;
  final String? currentLocation;
  final bool? isAvailable;

  Map<String, dynamic> toJson() => _$CreateTransporterRequestToJson(this);
}

/// Pour PUT /transporters/{id} et PUT /agencies/{id}/transporters/{transporterId}.
///
/// Tous les champs sont optionnels — seuls ceux explicitement définis sont
/// envoyés au backend (via [toJson]), ce qui implémente un PATCH sémantique.
class UpdateTransporterRequest {
  const UpdateTransporterRequest({
    this.representantId,
    this.name,
    this.type,
    this.capacityWeightGrams,
    this.capacityHeightCm,
    this.capacityWidthCm,
    this.zones,
    this.phoneNumber,
    this.email,
    this.licenseNumber,
    this.vehicleInfo,
    this.status,
    this.currentLocation,
    this.isAvailable,
  });

  final String? representantId;
  final String? name;
  final String? type;
  final int? capacityWeightGrams;
  final int? capacityHeightCm;
  final int? capacityWidthCm;
  final List<String>? zones;
  final String? phoneNumber;
  final String? email;
  final String? licenseNumber;
  final String? vehicleInfo;
  final String? status;
  final String? currentLocation;
  final bool? isAvailable;

  /// Returns true when no field is set — caller can short-circuit the API call.
  bool get isEmpty =>
      representantId == null &&
      name == null &&
      type == null &&
      capacityWeightGrams == null &&
      capacityHeightCm == null &&
      capacityWidthCm == null &&
      zones == null &&
      phoneNumber == null &&
      email == null &&
      licenseNumber == null &&
      vehicleInfo == null &&
      status == null &&
      currentLocation == null &&
      isAvailable == null;

  Map<String, dynamic> toJson() {
    final map = <String, dynamic>{};
    if (representantId != null) map['representantId'] = representantId;
    if (name != null) map['name'] = name;
    if (type != null) map['type'] = type;
    if (capacityWeightGrams != null) {
      map['capacityWeightGrams'] = capacityWeightGrams;
    }
    if (capacityHeightCm != null) map['capacityHeightCm'] = capacityHeightCm;
    if (capacityWidthCm != null) map['capacityWidthCm'] = capacityWidthCm;
    if (zones != null) map['zones'] = zones;
    if (phoneNumber != null) map['phoneNumber'] = phoneNumber;
    if (email != null) map['email'] = email;
    if (licenseNumber != null) map['licenseNumber'] = licenseNumber;
    if (vehicleInfo != null) map['vehicleInfo'] = vehicleInfo;
    if (status != null &&
        TransporterOperationalStatus.values.contains(status)) {
      map['status'] = status;
    }
    if (currentLocation != null) map['currentLocation'] = currentLocation;
    if (isAvailable != null) map['isAvailable'] = isAvailable;
    return map;
  }
}

/// Pour POST /transporters/become (pas de representantId, déduit du JWT)
class BecomeTransporterRequest {
  const BecomeTransporterRequest({
    required this.name,
    required this.type,
    required this.capacityWeightGrams,
    required this.capacityHeightCm,
    required this.capacityWidthCm,
    required this.zones,
    required this.phoneNumber,
    this.email,
    this.licenseNumber,
    this.vehicleInfo,
    this.status,
    this.currentLocation,
    this.isAvailable,
  });

  final String name;
  final String type;
  final int capacityWeightGrams;
  final int capacityHeightCm;
  final int capacityWidthCm;
  final List<String> zones;
  final String phoneNumber;
  final String? email;
  final String? licenseNumber;
  final String? vehicleInfo;
  final String? status;
  final String? currentLocation;
  final bool? isAvailable;

  Map<String, dynamic> toJson() {
    final map = <String, dynamic>{
      'name': name,
      'type': type,
      'capacityWeightGrams': capacityWeightGrams,
      'capacityHeightCm': capacityHeightCm,
      'capacityWidthCm': capacityWidthCm,
      'zones': zones,
      'phoneNumber': phoneNumber,
    };
    if (email != null) map['email'] = email;
    if (licenseNumber != null) map['licenseNumber'] = licenseNumber;
    if (vehicleInfo != null) map['vehicleInfo'] = vehicleInfo;
    if (status != null && TransporterOperationalStatus.values.contains(status)) {
      map['status'] = status;
    }
    if (currentLocation != null) map['currentLocation'] = currentLocation;
    if (isAvailable != null) map['isAvailable'] = isAvailable;
    return map;
  }
}
