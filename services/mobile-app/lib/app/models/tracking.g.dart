// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'tracking.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

TrackingResponse _$TrackingResponseFromJson(Map<String, dynamic> json) =>
    TrackingResponse(
      packageId: json['packageId']?.toString() ?? '',
      trackingCode: json['trackingCode']?.toString() ?? '',
      currentStatus: json['currentStatus']?.toString() ?? '',
      currentLocation: json['currentLocation'] as String?,
      estimatedDelivery: json['estimatedDelivery'] == null
          ? null
          : DateTime.parse(json['estimatedDelivery'] as String),
      events: (json['events'] as List<dynamic>)
          .map((e) => TrackingEvent.fromJson(e as Map<String, dynamic>))
          .toList(),
      lastUpdate: json['lastUpdate'] == null
          ? null
          : DateTime.parse(json['lastUpdate'] as String),
    );

Map<String, dynamic> _$TrackingResponseToJson(TrackingResponse instance) =>
    <String, dynamic>{
      'packageId': instance.packageId,
      'trackingCode': instance.trackingCode,
      'currentStatus': instance.currentStatus,
      'currentLocation': instance.currentLocation,
      'estimatedDelivery': instance.estimatedDelivery?.toIso8601String(),
      'events': instance.events,
      'lastUpdate': instance.lastUpdate?.toIso8601String(),
    };

TrackingEvent _$TrackingEventFromJson(Map<String, dynamic> json) =>
    TrackingEvent(
      step: json['step']?.toString() ?? '',
      status: json['status'] as String,
      timestamp: DateTime.parse(json['timestamp'] as String),
      location: json['location'] as String?,
      scannerId: json['scannerId'] as String?,
      scannerRole: json['scannerRole'] as String?,
      estimatedNext: json['estimatedNext'] == null
          ? null
          : DateTime.parse(json['estimatedNext'] as String),
    );

Map<String, dynamic> _$TrackingEventToJson(TrackingEvent instance) =>
    <String, dynamic>{
      'step': instance.step,
      'status': instance.status,
      'timestamp': instance.timestamp.toIso8601String(),
      'location': instance.location,
      'scannerId': instance.scannerId,
      'scannerRole': instance.scannerRole,
      'estimatedNext': instance.estimatedNext?.toIso8601String(),
    };
