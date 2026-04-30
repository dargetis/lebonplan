import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../models/kyc_document.dart';
import '../repositories/logistics_repository.dart';
import 'auth_provider.dart';
import 'my_profile_provider.dart';

/// Resolves which KYC actor (transporter / relay-point / agency) is currently
/// active for the logged-in user.
///
/// `null` means there is nothing to gate (no relevant role active).
final myKycActorProvider = Provider<({KycActorType actor, String actorId})?>((
  ref,
) {
  final auth = ref.watch(authProvider);
  final role = auth.activeRole;
  if (role == null) return null;

  switch (role) {
    case 'transporter':
      final transporter = ref.watch(myTransporterProvider).valueOrNull;
      if (transporter == null) return null;
      return (actor: KycActorType.transporter, actorId: transporter.id);

    case 'relay_point_representative':
      final relay = ref.watch(myRelayPointProvider).valueOrNull;
      if (relay == null) return null;
      return (actor: KycActorType.relayPoint, actorId: relay.id);

    case 'agency_owner':
      // Agency endpoints use `me` instead of an ID.
      return (actor: KycActorType.agency, actorId: 'me');

    default:
      return null;
  }
});

/// Aggregated KYC snapshot for the current user — actor + status + uploaded
/// documents. Returns null when no relevant profile exists yet.
final myKycStatusProvider = FutureProvider<KycStatusSnapshot?>((ref) async {
  final actorRef = ref.watch(myKycActorProvider);
  if (actorRef == null) return null;

  final repo = ref.watch(logisticsRepositoryProvider);

  String? kycStatus;
  switch (actorRef.actor) {
    case KycActorType.transporter:
      kycStatus = ref.watch(myTransporterProvider).valueOrNull?.kycStatus;
      break;
    case KycActorType.relayPoint:
      kycStatus = ref.watch(myRelayPointProvider).valueOrNull?.kycStatus;
      break;
    case KycActorType.agency:
      // Agency KYC status is fetched from `/agencies/me` — for now the
      // banner relies on documents only.
      kycStatus = null;
      break;
  }

  List<KycDocument> documents;
  try {
    documents = await repo.listKycDocuments(
      actor: actorRef.actor,
      actorId: actorRef.actorId,
    );
  } catch (_) {
    documents = const [];
  }

  return KycStatusSnapshot(
    actor: actorRef.actor,
    actorId: actorRef.actorId,
    kycStatus: kycStatus,
    documents: documents,
  );
});

/// Tracks whether the user has voluntarily skipped the KYC setup screen
/// during the current session. Resets on logout.
final kycSetupSkippedProvider = StateProvider<bool>((ref) => false);

/// Returns true when the router must hard-gate the user to the KYC setup
/// screen on next navigation.
///
/// Logic:
/// - The user has a logistics actor (transporter / relay / agency).
/// - The user has NOT skipped the setup during this session.
/// - No KYC document has been uploaded yet (= initial setup).
final needsKycSetupProvider = Provider<bool>((ref) {
  final actorRef = ref.watch(myKycActorProvider);
  if (actorRef == null) return false;

  final skipped = ref.watch(kycSetupSkippedProvider);
  if (skipped) return false;

  final snapshot = ref.watch(myKycStatusProvider).valueOrNull;
  if (snapshot == null) return false;

  if (snapshot.isApproved) return false;

  return snapshot.isEmpty;
});

/// True when the user has at least one rejected document, so we should show
/// a strong red banner asking them to re-upload.
final hasRejectedKycProvider = Provider<bool>((ref) {
  final snapshot = ref.watch(myKycStatusProvider).valueOrNull;
  if (snapshot == null) return false;
  if (snapshot.isRejected) return true;
  return snapshot.documents.any((d) => d.isRejected);
});

/// True when the KYC banner should still be shown on Home (= not approved
/// yet OR has rejected documents). Used by Home to decide whether to render
/// the banner.
final showKycBannerProvider = Provider<bool>((ref) {
  final snapshot = ref.watch(myKycStatusProvider).valueOrNull;
  if (snapshot == null) return false;
  if (snapshot.isApproved) return false;
  return true;
});
