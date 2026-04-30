/// Backend `AgencyInvitationCodeResponseDto`.
class AgencyInvitationCode {
  const AgencyInvitationCode({
    required this.agencyId,
    required this.agencyName,
    required this.code,
    this.expiresAt,
    this.isActive = true,
  });

  final String agencyId;
  final String agencyName;

  /// The actual code value to share with new actors. Null if the agency does
  /// not have an active code yet.
  final String? code;
  final DateTime? expiresAt;
  final bool isActive;

  factory AgencyInvitationCode.fromJson(Map<String, dynamic> json) {
    String? code;
    DateTime? expires;
    bool active = true;

    final raw = json['invitationCode'];
    if (raw is String) {
      code = raw;
    } else if (raw is Map) {
      code = raw['code']?.toString() ?? raw['value']?.toString();
      final exp = raw['expiresAt']?.toString();
      if (exp != null) expires = DateTime.tryParse(exp);
      final activeRaw = raw['isActive'];
      if (activeRaw is bool) active = activeRaw;
    }

    return AgencyInvitationCode(
      agencyId: json['agencyId']?.toString() ?? '',
      agencyName: json['agencyName']?.toString() ?? '',
      code: code,
      expiresAt: expires,
      isActive: active,
    );
  }
}

/// Mirrors `actorType` enum in `CreateAgencyAttachmentRequestDto`.
class AgencyAttachmentActorType {
  const AgencyAttachmentActorType._();
  static const transporter = 'TRANSPORTER';
  static const relayPoint = 'RELAY_POINT';
  static const values = [transporter, relayPoint];
}

/// Mirrors the status enum of `AgencyAttachmentRequestResponseDto`.
class AgencyAttachmentStatus {
  const AgencyAttachmentStatus._();
  static const pending = 'pending';
  static const approved = 'approved';
  static const rejected = 'rejected';
  static const cancelled = 'cancelled';
  static const values = [pending, approved, rejected, cancelled];
}

/// Backend `AgencyAttachmentRequestResponseDto`.
class AgencyAttachmentRequest {
  const AgencyAttachmentRequest({
    required this.id,
    required this.agencyId,
    required this.agencyName,
    required this.actorType,
    required this.actorId,
    required this.actorName,
    required this.requesterUserId,
    required this.submittedCode,
    required this.status,
    this.rejectionReason,
    this.reviewedAt,
    required this.createdAt,
    required this.updatedAt,
  });

  final String id;
  final String agencyId;
  final String agencyName;
  final String actorType;
  final String actorId;
  final String actorName;
  final String requesterUserId;
  final String submittedCode;
  final String status;
  final String? rejectionReason;
  final DateTime? reviewedAt;
  final DateTime createdAt;
  final DateTime updatedAt;

  bool get isPending => status == AgencyAttachmentStatus.pending;
  bool get isApproved => status == AgencyAttachmentStatus.approved;
  bool get isRejected => status == AgencyAttachmentStatus.rejected;
  bool get isCancelled => status == AgencyAttachmentStatus.cancelled;

  factory AgencyAttachmentRequest.fromJson(Map<String, dynamic> json) {
    String? rejectionReason;
    final reasonRaw = json['rejectionReason'];
    if (reasonRaw is String) {
      rejectionReason = reasonRaw;
    } else if (reasonRaw is Map && reasonRaw['reason'] is String) {
      rejectionReason = reasonRaw['reason'] as String;
    }

    DateTime? reviewedAt;
    final reviewedRaw = json['reviewedAt'];
    if (reviewedRaw is String) {
      reviewedAt = DateTime.tryParse(reviewedRaw);
    } else if (reviewedRaw is Map && reviewedRaw['date'] is String) {
      reviewedAt = DateTime.tryParse(reviewedRaw['date'] as String);
    }

    return AgencyAttachmentRequest(
      id: json['id']?.toString() ?? '',
      agencyId: json['agencyId']?.toString() ?? '',
      agencyName: json['agencyName']?.toString() ?? '',
      actorType: json['actorType']?.toString() ?? '',
      actorId: json['actorId']?.toString() ?? '',
      actorName: json['actorName']?.toString() ?? '',
      requesterUserId: json['requesterUserId']?.toString() ?? '',
      submittedCode: json['submittedCode']?.toString() ?? '',
      status: json['status']?.toString() ?? AgencyAttachmentStatus.pending,
      rejectionReason: rejectionReason,
      reviewedAt: reviewedAt,
      createdAt: DateTime.tryParse(json['createdAt']?.toString() ?? '') ??
          DateTime.now(),
      updatedAt: DateTime.tryParse(json['updatedAt']?.toString() ?? '') ??
          DateTime.now(),
    );
  }
}

/// Body for `POST /agencies/invitations/requests`.
class CreateAgencyAttachmentRequest {
  const CreateAgencyAttachmentRequest({
    required this.actorType,
    required this.actorId,
    required this.code,
  });

  final String actorType;
  final String actorId;
  final String code;

  Map<String, dynamic> toJson() => {
        'actorType': actorType,
        'actorId': actorId,
        'code': code,
      };
}
