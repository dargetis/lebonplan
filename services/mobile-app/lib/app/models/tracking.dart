import 'package:json_annotation/json_annotation.dart';

part 'tracking.g.dart';

@JsonSerializable()
class TrackingResponse {
  const TrackingResponse({
    required this.packageId,
    required this.trackingCode,
    required this.currentStatus,
    this.currentLocation,
    this.estimatedDelivery,
    required this.events,
    this.lastUpdate,
  });

  final String packageId;
  final String trackingCode;
  final String currentStatus;
  final String? currentLocation;
  final DateTime? estimatedDelivery;
  final List<TrackingEvent> events;
  final DateTime? lastUpdate;

  factory TrackingResponse.fromJson(Map<String, dynamic> json) =>
      _$TrackingResponseFromJson(json);
  Map<String, dynamic> toJson() => _$TrackingResponseToJson(this);
}

@JsonSerializable()
class TrackingEvent {
  const TrackingEvent({
    required this.step,
    required this.status,
    required this.timestamp,
    this.location,
    this.scannerId,
    this.scannerRole,
    this.estimatedNext,
  });

  final String step;
  final String status;
  final DateTime timestamp;
  final String? location;
  final String? scannerId;
  final String? scannerRole;
  final DateTime? estimatedNext;

  factory TrackingEvent.fromJson(Map<String, dynamic> json) => _$TrackingEventFromJson(json);
  Map<String, dynamic> toJson() => _$TrackingEventToJson(this);
}
