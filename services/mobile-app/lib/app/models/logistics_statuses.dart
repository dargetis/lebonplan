class LogisticsKycStatus {
  const LogisticsKycStatus._();

  static const pending = 'pending';
  static const approved = 'approved';
  static const rejected = 'rejected';
  static const exempt = 'exempt';

  static const values = [pending, approved, rejected, exempt];
}

class RelayPointStatus {
  const RelayPointStatus._();

  static const active = 'active';
  static const inactive = 'inactive';
  static const maintenance = 'maintenance';
  static const full = 'full';

  static const values = [active, inactive, maintenance, full];
  static const editableValues = [active, maintenance, full];
}

class DeliveryStepStatus {
  const DeliveryStepStatus._();

  static const pending = 'pending';
  static const active = 'active';
  static const completed = 'completed';
  static const failed = 'failed';
  static const skipped = 'skipped';
  static const cancelled = 'cancelled';
  static const inProgress = 'in_progress';

  static const values = [
    pending,
    active,
    completed,
    failed,
    skipped,
    cancelled,
    inProgress,
  ];
}

class DeliveryStatus {
  const DeliveryStatus._();

  static const pending = 'pending';
  static const inProgress = 'in_progress';
  static const completed = 'completed';
  static const failed = 'failed';
  static const cancelled = 'cancelled';

  static const values = [pending, inProgress, completed, failed, cancelled];
}

class TransporterOperationalStatus {
  const TransporterOperationalStatus._();

  static const encourse = 'ENCOURSE';
  static const libre = 'LIBRE';

  static const values = [encourse, libre];
}

class TrackingStatus {
  const TrackingStatus._();

  static const created = 'CREATED';
  static const deposited = 'DEPOSITED';
  static const inTransit = 'IN_TRANSIT';
  static const delivered = 'DELIVERED';
  static const returned = 'RETURNED';
  static const sellerHandoffInProgress = 'SELLER_HANDOFF_IN_PROGRESS';
  static const sellerHandoffCompleted = 'SELLER_HANDOFF_COMPLETED';
  static const relayPointReceived = 'RELAY_POINT_RECEIVED';
  static const relayPointReadyForPickup = 'RELAY_POINT_READY_FOR_PICKUP';
  static const relayPointHandedToTransporter = 'RELAY_POINT_HANDED_TO_TRANSPORTER';
  static const buyerPickupInProgress = 'BUYER_PICKUP_IN_PROGRESS';
  static const buyerPickupCompleted = 'BUYER_PICKUP_COMPLETED';
  static const exception = 'EXCEPTION';
}

List<String> parseTransporterZonesInput(String raw) {
  return raw
      .split(RegExp(r'[,;\n]'))
      .map((value) => value.trim())
      .where((value) => value.isNotEmpty)
      .toList(growable: false);
}

String formatTransporterZones(List<String>? zones) {
  if (zones == null || zones.isEmpty) {
    return '';
  }
  return zones.join(', ');
}

/// Returns true when a tracking status represents a successful, completed
/// state in the customer journey (delivered, picked up, etc.).
bool isCompletedTrackingStatus(String status) {
  switch (status) {
    case TrackingStatus.delivered:
    case TrackingStatus.buyerPickupCompleted:
    case TrackingStatus.relayPointReadyForPickup:
      return true;
    default:
      return false;
  }
}

/// Returns true when a tracking status represents a failure/exception.
bool isFailedTrackingStatus(String status) {
  switch (status) {
    case TrackingStatus.exception:
    case TrackingStatus.returned:
      return true;
    default:
      return false;
  }
}

/// Converts a snake_case tracking step (`package_created`,
/// `scanned_at_relay`) into a human-readable French label.
String humanizeTrackingStep(String step) {
  if (step.isEmpty) return '';
  const overrides = {
    'package_created': 'Colis créé',
    'seller_handoff_initiated': 'Remise vendeur démarrée',
    'seller_handoff_completed': 'Remise vendeur effectuée',
    'in_transit': 'En transit',
    'relay_point_received': 'Reçu au point relais',
    'relay_point_ready_for_pickup': 'Disponible au retrait',
    'relay_point_handed_to_transporter': 'Remis au transporteur',
    'buyer_pickup_in_progress': 'Retrait acheteur en cours',
    'buyer_pickup_completed': 'Retrait acheteur effectué',
    'delivered': 'Livré',
    'returned': 'Retourné',
    'exception': 'Incident logistique',
  };
  final lowered = step.toLowerCase();
  if (overrides.containsKey(lowered)) return overrides[lowered]!;

  // Generic fallback: replace separators + capitalize first letter.
  final words = lowered.replaceAll(RegExp(r'[_-]+'), ' ').split(' ');
  if (words.isEmpty) return step;
  final first = words.first;
  final rest = words.skip(1).join(' ');
  final capitalized =
      first.isNotEmpty ? first[0].toUpperCase() + first.substring(1) : first;
  return rest.isEmpty ? capitalized : '$capitalized $rest';
}
