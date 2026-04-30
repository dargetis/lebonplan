import 'dart:io';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';

import '../../../app/api/api_error_handler.dart';
import '../../../app/models/kyc_document.dart';
import '../../../app/providers/kyc_provider.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/router/router.dart';
import '../../../app/theme/app_theme.dart';
import '../widgets/kyc_document_tile.dart';
import '../widgets/kyc_skip_dialog.dart';

class KycSetupScreen extends ConsumerStatefulWidget {
  const KycSetupScreen({super.key, this.fromBanner = false});

  /// True when the screen was opened from the Home banner ("Compléter mon
  /// dossier"), in which case the back button is enabled.
  final bool fromBanner;

  @override
  ConsumerState<KycSetupScreen> createState() => _KycSetupScreenState();
}

class _KycSetupScreenState extends ConsumerState<KycSetupScreen> {
  /// Document type currently being uploaded (only one at a time).
  String? _uploadingType;

  /// Latest progress for the in-flight upload. `null` while indeterminate.
  double? _uploadingProgress;

  bool _downloadingContract = false;

  Future<void> _pickAndUpload({
    required KycActorType actor,
    required String actorId,
    required String documentType,
  }) async {
    final isContract = documentType == KycDocumentType.signedContract;
    String? filePath;
    String? filename;

    try {
      if (isContract) {
        final picked = await FilePicker.pickFiles(
          type: FileType.custom,
          allowedExtensions: const ['pdf'],
          withData: false,
        );
        if (picked == null || picked.files.isEmpty) return;
        filePath = picked.files.single.path;
        filename = picked.files.single.name;
      } else {
        final source = await _pickImageSource();
        if (source == null) return;

        final picker = ImagePicker();
        final XFile? image = await picker.pickImage(
          source: source,
          imageQuality: 85,
          maxWidth: 2400,
        );
        if (image == null) return;
        filePath = image.path;
        filename = image.name;
      }
    } catch (e) {
      if (!mounted) return;
      _showError('Impossible de sélectionner le fichier : ${e.toString()}');
      return;
    }

    if (filePath == null) return;

    setState(() {
      _uploadingType = documentType;
      _uploadingProgress = null;
    });

    try {
      final repo = ref.read(logisticsRepositoryProvider);
      await repo.uploadKycDocument(
        actor: actor,
        actorId: actorId,
        documentType: documentType,
        filePath: filePath,
        filename: filename,
        onProgress: (sent, total) {
          if (total <= 0) return;
          if (!mounted) return;
          setState(() => _uploadingProgress = sent / total);
        },
      );

      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            '${kycDocumentTypeLabel(documentType)} envoyé.',
          ),
          backgroundColor: AppTheme.successColor,
        ),
      );
      ref.invalidate(myKycStatusProvider);
    } catch (e) {
      if (!mounted) return;
      _showError(
        ApiErrorHandler.extract(
          e,
          fallback: 'Échec du téléversement. Réessayez.',
          overrides: const {
            413: 'Le fichier est trop volumineux. Réduisez la taille puis réessayez.',
            415: 'Format de fichier non supporté.',
          },
        ),
      );
    } finally {
      if (mounted) {
        setState(() {
          _uploadingType = null;
          _uploadingProgress = null;
        });
      }
    }
  }

  Future<ImageSource?> _pickImageSource() async {
    return showModalBottomSheet<ImageSource>(
      context: context,
      backgroundColor: AppTheme.surfaceDark,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (sheetCtx) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const SizedBox(height: 8),
            Container(
              width: 40,
              height: 4,
              decoration: BoxDecoration(
                color: AppTheme.dividerDark,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
            const SizedBox(height: 16),
            ListTile(
              leading: const Icon(Icons.photo_camera_outlined,
                  color: AppTheme.primaryLight),
              title: const Text('Prendre une photo',
                  style: TextStyle(color: AppTheme.textLight)),
              onTap: () => Navigator.pop(sheetCtx, ImageSource.camera),
            ),
            ListTile(
              leading: const Icon(Icons.photo_library_outlined,
                  color: AppTheme.primaryLight),
              title: const Text('Choisir depuis la galerie',
                  style: TextStyle(color: AppTheme.textLight)),
              onTap: () => Navigator.pop(sheetCtx, ImageSource.gallery),
            ),
            const SizedBox(height: 8),
          ],
        ),
      ),
    );
  }

  Future<void> _downloadContract(KycActorType actor) async {
    setState(() => _downloadingContract = true);
    try {
      final repo = ref.read(logisticsRepositoryProvider);
      final bytes = await repo.downloadKycContractTemplate(actor);
      final dir = await getTemporaryDirectory();
      final file =
          File('${dir.path}/contrat_${actor.apiPath}_${DateTime.now().millisecondsSinceEpoch}.pdf');
      await file.writeAsBytes(bytes, flush: true);
      if (!mounted) return;
      await SharePlus.instance.share(
        ShareParams(
          files: [XFile(file.path, mimeType: 'application/pdf')],
          subject: 'Contrat ${actor.apiPath}',
          text:
              'Téléchargez et signez le contrat avant de l\'uploader dans l\'application.',
        ),
      );
    } catch (e) {
      if (!mounted) return;
      _showError(ApiErrorHandler.extract(
        e,
        fallback: 'Impossible de télécharger le contrat pour le moment.',
      ));
    } finally {
      if (mounted) setState(() => _downloadingContract = false);
    }
  }

  Future<void> _handleSkip(KycActorType actor) async {
    final confirmed = await KycSkipDialog.show(context, actor);
    if (!confirmed || !mounted) return;
    ref.read(kycSetupSkippedProvider.notifier).state = true;
    if (mounted) context.go(AppRoutes.home);
  }

  void _handleContinue() {
    if (mounted) context.go(AppRoutes.home);
  }

  void _showError(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: AppTheme.errorColor,
        duration: const Duration(seconds: 4),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final actorRef = ref.watch(myKycActorProvider);
    final snapshotAsync = ref.watch(myKycStatusProvider);

    return Scaffold(
      backgroundColor: AppTheme.backgroundDark,
      appBar: AppBar(
        title: const Text('Vérification d\'identité'),
        leading: widget.fromBanner
            ? IconButton(
                icon: const Icon(Icons.arrow_back),
                onPressed: () => context.pop(),
              )
            : const SizedBox.shrink(),
        automaticallyImplyLeading: widget.fromBanner,
      ),
      body: snapshotAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => _ErrorView(
          message: ApiErrorHandler.extract(e,
              fallback: 'Impossible de charger votre dossier KYC.'),
          onRetry: () => ref.invalidate(myKycStatusProvider),
        ),
        data: (snapshot) {
          if (snapshot == null || actorRef == null) {
            return const _ErrorView(
              message:
                  'Aucun profil métier détecté. Contactez le support si le problème persiste.',
            );
          }
          return _KycSetupBody(
            snapshot: snapshot,
            actor: actorRef.actor,
            actorId: actorRef.actorId,
            uploadingType: _uploadingType,
            uploadingProgress: _uploadingProgress,
            downloadingContract: _downloadingContract,
            allowBack: widget.fromBanner,
            onUpload: _pickAndUpload,
            onDownloadContract: () => _downloadContract(actorRef.actor),
            onSkip: () => _handleSkip(actorRef.actor),
            onContinue: _handleContinue,
            onRefresh: () async {
              ref.invalidate(myKycStatusProvider);
              await ref.read(myKycStatusProvider.future);
            },
          );
        },
      ),
    );
  }
}

class _KycSetupBody extends StatelessWidget {
  const _KycSetupBody({
    required this.snapshot,
    required this.actor,
    required this.actorId,
    required this.uploadingType,
    required this.uploadingProgress,
    required this.downloadingContract,
    required this.allowBack,
    required this.onUpload,
    required this.onDownloadContract,
    required this.onSkip,
    required this.onContinue,
    required this.onRefresh,
  });

  final KycStatusSnapshot snapshot;
  final KycActorType actor;
  final String actorId;
  final String? uploadingType;
  final double? uploadingProgress;
  final bool downloadingContract;
  final bool allowBack;
  final Future<void> Function({
    required KycActorType actor,
    required String actorId,
    required String documentType,
  }) onUpload;
  final VoidCallback onDownloadContract;
  final VoidCallback onSkip;
  final VoidCallback onContinue;
  final Future<void> Function() onRefresh;

  @override
  Widget build(BuildContext context) {
    final required = snapshot.requiredDocumentTypes;
    final uploadedCount =
        required.where((t) => snapshot.latestByType(t) != null).length;
    final progress = required.isEmpty ? 0.0 : uploadedCount / required.length;

    return RefreshIndicator(
      onRefresh: onRefresh,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
        children: [
          _Header(actor: actor, progress: progress),
          const SizedBox(height: 16),
          if (snapshot.isRejected)
            _RejectedBanner(
                reason: snapshot.documents
                    .firstWhere((d) => d.isRejected,
                        orElse: () => snapshot.documents.first)
                    .rejectionReason),
          const SizedBox(height: 8),
          ...required.map(
            (type) {
              final doc = snapshot.latestByType(type);
              return KycDocumentTile(
                documentType: type,
                uploaded: doc,
                uploading: uploadingType == type,
                uploadProgress: uploadingType == type ? uploadingProgress : null,
                onUpload: () => onUpload(
                  actor: actor,
                  actorId: actorId,
                  documentType: type,
                ),
                onDownloadContract: type == KycDocumentType.signedContract
                    ? (downloadingContract ? null : onDownloadContract)
                    : null,
              );
            },
          ),
          const SizedBox(height: 12),
          _ActionsRow(
            allUploaded: snapshot.hasAllRequiredDocuments,
            allowBack: allowBack,
            onSkip: onSkip,
            onContinue: onContinue,
          ),
          const SizedBox(height: 12),
          const _SecurityNote(),
        ],
      ),
    );
  }
}

class _Header extends StatelessWidget {
  const _Header({required this.actor, required this.progress});

  final KycActorType actor;
  final double progress;

  @override
  Widget build(BuildContext context) {
    final percentage = (progress * 100).round();
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            AppTheme.primaryColor.withValues(alpha: 0.9),
            AppTheme.primaryDark,
          ],
        ),
        borderRadius: BorderRadius.circular(18),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.18),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(Icons.shield_outlined,
                    color: Colors.white, size: 22),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      _titleFor(actor),
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                        color: Colors.white,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      _subtitleFor(actor),
                      style: const TextStyle(
                        fontSize: 13,
                        color: Colors.white70,
                        height: 1.4,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(8),
                  child: LinearProgressIndicator(
                    value: progress,
                    minHeight: 8,
                    backgroundColor: Colors.white.withValues(alpha: 0.2),
                    valueColor: const AlwaysStoppedAnimation<Color>(
                        AppTheme.accentColor),
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Text(
                '$percentage %',
                style: const TextStyle(
                  color: Colors.white,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  String _titleFor(KycActorType actor) => switch (actor) {
        KycActorType.transporter => 'Activez votre profil transporteur',
        KycActorType.relayPoint => 'Activez votre point relais',
        KycActorType.agency => 'Activez votre agence',
      };

  String _subtitleFor(KycActorType actor) => switch (actor) {
        KycActorType.transporter =>
          'Quelques documents pour valider votre identité, votre véhicule et notre contrat.',
        KycActorType.relayPoint =>
          'Quelques documents pour valider votre identité, votre boutique et notre contrat.',
        KycActorType.agency =>
          'Validation de l\'agence : identité du gérant et contrat signé.',
      };
}

class _ActionsRow extends StatelessWidget {
  const _ActionsRow({
    required this.allUploaded,
    required this.allowBack,
    required this.onSkip,
    required this.onContinue,
  });

  final bool allUploaded;
  final bool allowBack;
  final VoidCallback onSkip;
  final VoidCallback onContinue;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        SizedBox(
          width: double.infinity,
          child: ElevatedButton.icon(
            onPressed: onContinue,
            icon: Icon(allUploaded ? Icons.check_circle : Icons.home_outlined),
            label: Text(allUploaded
                ? 'J\'ai terminé, valider mon dossier'
                : 'Continuer'),
            style: ElevatedButton.styleFrom(
              backgroundColor: AppTheme.accentColor,
              foregroundColor: AppTheme.secondaryColor,
              padding: const EdgeInsets.symmetric(vertical: 14),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
              textStyle: const TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ),
        if (!allowBack) ...[
          const SizedBox(height: 8),
          TextButton(
            onPressed: onSkip,
            style: TextButton.styleFrom(
              padding: const EdgeInsets.symmetric(vertical: 12),
              foregroundColor: AppTheme.textLightSecondary,
            ),
            child: const Text(
              'Plus tard',
              style: TextStyle(fontWeight: FontWeight.w500),
            ),
          ),
        ],
      ],
    );
  }
}

class _RejectedBanner extends StatelessWidget {
  const _RejectedBanner({this.reason});
  final String? reason;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppTheme.errorColor.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: AppTheme.errorColor.withValues(alpha: 0.4),
        ),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(Icons.cancel_outlined, color: AppTheme.errorColor),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Dossier rejeté',
                  style: TextStyle(
                    color: AppTheme.errorColor,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  reason?.isNotEmpty == true
                      ? reason!
                      : 'Veuillez recharger les documents marqués en rouge.',
                  style: const TextStyle(
                    color: AppTheme.textLight,
                    fontSize: 13,
                    height: 1.4,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _SecurityNote extends StatelessWidget {
  const _SecurityNote();

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppTheme.surfaceDark,
        borderRadius: BorderRadius.circular(10),
      ),
      child: const Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(Icons.lock_outline,
              color: AppTheme.textLightSecondary, size: 18),
          SizedBox(width: 10),
          Expanded(
            child: Text(
              'Vos documents sont chiffrés. Ils ne servent qu\'à vérifier votre identité et activer votre compte logistique.',
              style: TextStyle(
                fontSize: 12,
                color: AppTheme.textLightSecondary,
                height: 1.4,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ErrorView extends StatelessWidget {
  const _ErrorView({required this.message, this.onRetry});
  final String message;
  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.error_outline,
                color: AppTheme.errorColor, size: 48),
            const SizedBox(height: 12),
            Text(
              message,
              textAlign: TextAlign.center,
              style: const TextStyle(color: AppTheme.textLight),
            ),
            if (onRetry != null) ...[
              const SizedBox(height: 16),
              FilledButton.icon(
                onPressed: onRetry,
                icon: const Icon(Icons.refresh),
                label: const Text('Réessayer'),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
