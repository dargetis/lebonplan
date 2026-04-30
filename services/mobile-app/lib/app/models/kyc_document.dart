import 'logistics_statuses.dart';

/// API document types — must stay in sync with the backend OpenAPI enum.
class KycDocumentType {
  const KycDocumentType._();

  static const identityFront = 'IDENTITY_FRONT';
  static const identityBack = 'IDENTITY_BACK';
  static const selfie = 'SELFIE';
  static const drivingLicense = 'DRIVING_LICENSE';
  static const vehiclePhoto = 'VEHICLE_PHOTO';
  static const shopFrontPhoto = 'SHOP_FRONT_PHOTO';
  static const shopInteriorPhoto = 'SHOP_INTERIOR_PHOTO';
  static const signedContract = 'SIGNED_CONTRACT';

  static const values = [
    identityFront,
    identityBack,
    selfie,
    drivingLicense,
    vehiclePhoto,
    shopFrontPhoto,
    shopInteriorPhoto,
    signedContract,
  ];
}

/// Per-document status — `pending` / `approved` / `rejected`.
class KycDocumentStatus {
  const KycDocumentStatus._();

  static const pending = 'pending';
  static const approved = 'approved';
  static const rejected = 'rejected';
}

/// Type of actor that owns a KYC profile (= the path segment used by the API).
enum KycActorType {
  transporter('transporter'),
  relayPoint('relay-point'),
  agency('agency');

  const KycActorType(this.apiPath);

  /// Path segment used by the contract template endpoint :
  /// `GET /kyc/contracts/{actorType}/template`.
  final String apiPath;
}

/// Maps each actor type to the documents the backend expects.
///
/// Source: `UploadKycDocumentDto.documentType` enum + business rules from the
/// API description (transporter needs vehicle proofs, relay needs shop proofs).
class KycRequiredDocuments {
  const KycRequiredDocuments._();

  static const _common = [
    KycDocumentType.identityFront,
    KycDocumentType.identityBack,
    KycDocumentType.selfie,
    KycDocumentType.signedContract,
  ];

  static const transporter = [
    ..._common,
    KycDocumentType.drivingLicense,
    KycDocumentType.vehiclePhoto,
  ];

  static const relayPoint = [
    ..._common,
    KycDocumentType.shopFrontPhoto,
    KycDocumentType.shopInteriorPhoto,
  ];

  static const agency = _common;

  static List<String> forActor(KycActorType actor) => switch (actor) {
        KycActorType.transporter => transporter,
        KycActorType.relayPoint => relayPoint,
        KycActorType.agency => agency,
      };
}

/// Human-readable label for a document type, used in lists and tiles.
String kycDocumentTypeLabel(String type) {
  return switch (type) {
    KycDocumentType.identityFront => 'Pièce d\'identité (recto)',
    KycDocumentType.identityBack => 'Pièce d\'identité (verso)',
    KycDocumentType.selfie => 'Selfie de vérification',
    KycDocumentType.drivingLicense => 'Permis de conduire',
    KycDocumentType.vehiclePhoto => 'Photo du véhicule',
    KycDocumentType.shopFrontPhoto => 'Façade de la boutique',
    KycDocumentType.shopInteriorPhoto => 'Intérieur de la boutique',
    KycDocumentType.signedContract => 'Contrat signé',
    _ => type,
  };
}

/// Short helper text shown under each document tile to guide the user.
String kycDocumentTypeHint(String type) {
  return switch (type) {
    KycDocumentType.identityFront =>
      'CNI, passeport ou permis — face avec photo',
    KycDocumentType.identityBack => 'CNI, passeport ou permis — face arrière',
    KycDocumentType.selfie => 'Photo de vous tenant votre pièce d\'identité',
    KycDocumentType.drivingLicense => 'Recto verso ou photo claire',
    KycDocumentType.vehiclePhoto =>
      'Vue d\'ensemble du véhicule avec plaque visible',
    KycDocumentType.shopFrontPhoto => 'Vue extérieure avec enseigne',
    KycDocumentType.shopInteriorPhoto => 'Espace de stockage des colis',
    KycDocumentType.signedContract =>
      'Téléchargez le contrat type, signez-le, puis chargez le PDF',
    _ => '',
  };
}

/// `KycDocumentResponseDto` from the API.
class KycDocument {
  const KycDocument({
    required this.id,
    required this.documentType,
    required this.originalFilename,
    required this.mimeType,
    required this.status,
    this.rejectionReason,
    required this.storageRef,
    required this.createdAt,
    this.updatedAt,
  });

  final String id;
  final String documentType;
  final String originalFilename;
  final String mimeType;
  final String status;
  final String? rejectionReason;
  final String storageRef;
  final DateTime createdAt;
  final DateTime? updatedAt;

  bool get isPending => status == KycDocumentStatus.pending;
  bool get isApproved => status == KycDocumentStatus.approved;
  bool get isRejected => status == KycDocumentStatus.rejected;

  factory KycDocument.fromJson(Map<String, dynamic> json) {
    final reasonRaw = json['rejectionReason'];
    String? reason;
    if (reasonRaw is String) {
      reason = reasonRaw;
    } else if (reasonRaw is Map && reasonRaw['reason'] is String) {
      reason = reasonRaw['reason'] as String;
    }

    return KycDocument(
      id: json['id']?.toString() ?? '',
      documentType: json['documentType']?.toString() ?? '',
      originalFilename: json['originalFilename']?.toString() ?? '',
      mimeType: json['mimeType']?.toString() ?? '',
      status: json['status']?.toString() ?? LogisticsKycStatus.pending,
      rejectionReason: reason,
      storageRef: json['storageRef']?.toString() ?? '',
      createdAt: DateTime.tryParse(json['createdAt']?.toString() ?? '') ??
          DateTime.now(),
      updatedAt: json['updatedAt'] != null
          ? DateTime.tryParse(json['updatedAt'].toString())
          : null,
    );
  }
}

/// Aggregated KYC view used by the UI : `kycStatus` + the list of uploaded
/// documents for a given profile (= actor).
class KycStatusSnapshot {
  const KycStatusSnapshot({
    required this.actor,
    required this.actorId,
    required this.kycStatus,
    required this.documents,
  });

  /// `transporter` / `relay-point` / `agency`.
  final KycActorType actor;

  /// ID of the entity (transporter ID, relay point ID, "me" for agency).
  final String actorId;

  /// Aggregated KYC status of the actor (`pending` / `approved` / `rejected` /
  /// `exempt`). Null when the user has not yet created the underlying profile.
  final String? kycStatus;

  /// All documents uploaded for this actor.
  final List<KycDocument> documents;

  List<String> get requiredDocumentTypes =>
      KycRequiredDocuments.forActor(actor);

  /// Document types that have NOT been uploaded yet.
  List<String> get missingDocumentTypes {
    final uploaded = documents.map((d) => d.documentType).toSet();
    return requiredDocumentTypes.where((t) => !uploaded.contains(t)).toList();
  }

  /// Returns the most recent uploaded document for the given type, or null.
  KycDocument? latestByType(String type) {
    final matching = documents.where((d) => d.documentType == type).toList();
    if (matching.isEmpty) return null;
    matching.sort((a, b) => b.createdAt.compareTo(a.createdAt));
    return matching.first;
  }

  /// True when every required document has been uploaded at least once.
  bool get hasAllRequiredDocuments => missingDocumentTypes.isEmpty;

  /// True when no document has been uploaded yet — used to gate the
  /// initial KYC setup screen.
  bool get isEmpty => documents.isEmpty;

  /// Convenience flags for the UI.
  bool get isApproved =>
      kycStatus == LogisticsKycStatus.approved ||
      kycStatus == LogisticsKycStatus.exempt;
  bool get isRejected => kycStatus == LogisticsKycStatus.rejected;
  bool get isPending =>
      kycStatus == null || kycStatus == LogisticsKycStatus.pending;
}
