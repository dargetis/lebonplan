import 'package:flutter_test/flutter_test.dart';
import 'package:lebonplan_mobile/app/models/models.dart';

void main() {
  group('Agency requests', () {
    test('RegisterAgencyRequest serializes the new required logistics fields', () {
      const request = RegisterAgencyRequest(
        name: 'FINEX Transport',
        phoneNumber: '+237690000000',
        email: 'contact@finex.cm',
        address: '123 Avenue du Commerce, Bonanjo',
        city: 'Douala',
        licenseNumber: 'TL-2024-0042',
        description: 'Societe de transport inter-ville',
        metadata: {'source': 'mobile'},
      );

      expect(request.toJson(), {
        'name': 'FINEX Transport',
        'phoneNumber': '+237690000000',
        'email': 'contact@finex.cm',
        'address': '123 Avenue du Commerce, Bonanjo',
        'city': 'Douala',
        'licenseNumber': 'TL-2024-0042',
        'description': 'Societe de transport inter-ville',
        'metadata': {'source': 'mobile'},
      });
    });

    test('UpdateAgencyRequest omits null values and keeps metadata fields', () {
      const request = UpdateAgencyRequest(
        city: 'Yaounde',
        metadata: {'fleetSize': 12},
        isActive: true,
        kycStatus: LogisticsKycStatus.approved,
      );

      expect(request.toJson(), {
        'city': 'Yaounde',
        'metadata': {'fleetSize': 12},
        'isActive': true,
        'kycStatus': LogisticsKycStatus.approved,
      });
    });
  });

  group('Transporter models', () {
    test('Transporter parses zones sent as array', () {
      final transporter = Transporter.fromJson({
        'id': 'transporter-1',
        'representantId': 'user-1',
        'name': 'Transport Express',
        'type': 'MOTO',
        'capacityWeightGrams': 50000,
        'capacityHeightCm': '100',
        'capacityWidthCm': 80,
        'zones': ['cm:douala', 'cm:yaounde'],
        'phoneNumber': '+237690000000',
        'status': TransporterOperationalStatus.libre,
      });

      expect(transporter.zones, ['cm:douala', 'cm:yaounde']);
      expect(formatTransporterZones(transporter.zones), 'cm:douala, cm:yaounde');
    });

    test('CreateTransporterRequest serializes zones as array', () {
      const request = CreateTransporterRequest(
        representantId: 'user-1',
        name: 'Transport Express',
        type: 'TAXI',
        capacityWeightGrams: 50000,
        capacityHeightCm: 100,
        capacityWidthCm: 80,
        zones: ['cm:douala', 'cm:yaounde'],
        phoneNumber: '+237690000000',
      );

      expect(request.toJson(), {
        'representantId': 'user-1',
        'name': 'Transport Express',
        'type': 'TAXI',
        'capacityWeightGrams': 50000,
        'capacityHeightCm': 100,
        'capacityWidthCm': 80,
        'zones': ['cm:douala', 'cm:yaounde'],
        'phoneNumber': '+237690000000',
      });
    });
  });

  group('Relay point models', () {
    test('RelayPoint parses kyc status and numeric strings', () {
      final relayPoint = RelayPoint.fromJson({
        'id': 'relay-1',
        'representantId': 'user-2',
        'name': 'Point Relais Akwa',
        'address': 'Akwa',
        'latitude': '4.0511',
        'longitude': '9.7679',
        'capacityWeightGrams': '200000',
        'capacityHeightCm': '500',
        'capacityWidthCm': '500',
        'contactPhone': '+237690000001',
        'status': RelayPointStatus.inactive,
        'kycStatus': LogisticsKycStatus.pending,
      });

      expect(relayPoint.latitude, 4.0511);
      expect(relayPoint.longitude, 9.7679);
      expect(relayPoint.capacityWeightGrams, 200000);
      expect(relayPoint.capacityHeightCm, 500);
      expect(relayPoint.capacityWidthCm, 500);
      expect(relayPoint.status, RelayPointStatus.inactive);
      expect(relayPoint.kycStatus, LogisticsKycStatus.pending);
    });

    test('CreateRelayPointRequest serializes coordinates as strings', () {
      const request = CreateRelayPointRequest(
        representantId: 'user-2',
        name: 'Point Relais Akwa',
        address: 'Akwa',
        city: 'Douala',
        latitude: 4.0511,
        longitude: 9.7679,
        capacityWeightGrams: 200000,
        capacityHeightCm: 500,
        capacityWidthCm: 500,
        contactPhone: '+237690000001',
      );

      expect(request.toJson(), {
        'representantId': 'user-2',
        'name': 'Point Relais Akwa',
        'address': 'Akwa',
        'city': 'Douala',
        'latitude': '4.0511',
        'longitude': '9.7679',
        'capacityWeightGrams': 200000,
        'capacityHeightCm': 500,
        'capacityWidthCm': 500,
        'contactPhone': '+237690000001',
      });
    });
  });

  group('Delivery parsing', () {
    test('DeliveryStep accepts route-style keys from delivery route responses', () {
      final step = DeliveryStep.fromJson({
        'id': 'step-1',
        'deliveryId': 'delivery-1',
        'status': DeliveryStepStatus.active,
        'description': 'Transbordement vers Yaounde',
        'handlerType': 'TRANSPORTER',
        'recipientType': 'RELAY_POINT',
        'trackingCode': 'LBP-20250815-ABC123',
        'packageId': 'package-1',
        'packageStatus': DeliveryStatus.inProgress,
        'packageWeightGrams': '1200',
        'packageHeightCm': 15,
        'packageWidthCm': '8',
        'estimatedArrival': '2025-08-15T14:30:00Z',
        'relayPointId': 'relay-1',
      });

      expect(step.stepId, 'step-1');
      expect(step.stepStatus, DeliveryStepStatus.active);
      expect(step.packageCode, 'LBP-20250815-ABC123');
      expect(step.packageWeightGrams, 1200);
      expect(step.packageWidthCm, 8);
      expect(step.deliveryEstimatedEnd, DateTime.parse('2025-08-15T14:30:00Z'));
      expect(step.relayPointId, 'relay-1');
    });

    test('PackageAtRelayPoint accepts legacy step keys', () {
      final package = PackageAtRelayPoint.fromJson({
        'packageId': 'package-1',
        'packageCode': 'LBP-20250815-ABC123',
        'packageStatus': DeliveryStatus.inProgress,
        'stepId': 'step-1',
        'stepStatus': DeliveryStepStatus.completed,
        'stepHandlerType': 'RELAY_POINT',
        'stepRecipientType': 'TRANSPORTER',
      });

      expect(package.packageCode, 'LBP-20250815-ABC123');
      expect(package.stepId, 'step-1');
      expect(package.stepStatus, DeliveryStepStatus.completed);
      expect(package.stepHandlerType, 'RELAY_POINT');
    });
  });

  group('Tracking models', () {
    test('TrackingResponse parses new logistics tracking statuses', () {
      final tracking = TrackingResponse.fromJson({
        'packageId': 'package-1',
        'trackingCode': 'LBP-20250811-ABC123',
        'currentStatus': TrackingStatus.sellerHandoffInProgress,
        'currentLocation': 'Douala',
        'estimatedDelivery': '2025-08-13T14:00:00Z',
        'events': [
          {
            'step': 'seller_handoff',
            'status': TrackingStatus.created,
            'timestamp': '2025-08-11T01:30:00Z',
            'location': 'Depot vendeur',
            'scannerId': 'user-1',
            'scannerRole': 'SELLER',
            'estimatedNext': '2025-08-11T10:00:00Z',
          },
        ],
        'lastUpdate': '2025-08-11T02:15:00Z',
      });

      expect(tracking.currentStatus, TrackingStatus.sellerHandoffInProgress);
      expect(tracking.events, hasLength(1));
      expect(tracking.events.first.step, 'seller_handoff');
    });
  });
}
