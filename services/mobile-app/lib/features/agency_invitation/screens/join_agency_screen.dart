import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/api/api_error_handler.dart';
import '../../../app/models/agency_invitation.dart';
import '../../../app/providers/auth_provider.dart';
import '../../../app/providers/my_profile_provider.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/router/router.dart';
import '../../../app/theme/app_theme.dart';
import '../../../app/widgets/form_bottom_sheet.dart';

/// Screen used by the `transporter` and `relay_point_representative` roles
/// to send an attachment request to an agency, by entering an invitation
/// code shared by the agency owner.
class JoinAgencyScreen extends ConsumerStatefulWidget {
  const JoinAgencyScreen({super.key});

  @override
  ConsumerState<JoinAgencyScreen> createState() => _JoinAgencyScreenState();
}

class _JoinAgencyScreenState extends ConsumerState<JoinAgencyScreen> {
  final _formKey = GlobalKey<FormState>();
  final _codeCtl = TextEditingController();
  bool _submitting = false;

  @override
  void dispose() {
    _codeCtl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;

    final auth = ref.read(authProvider);
    final activeRole = auth.activeRole;
    String? actorType;
    String? actorId;

    if (activeRole == 'transporter') {
      final t = ref.read(myTransporterProvider).valueOrNull;
      if (t == null) {
        _showError('Créez d\'abord votre profil transporteur.');
        return;
      }
      actorType = AgencyAttachmentActorType.transporter;
      actorId = t.id;
    } else if (activeRole == 'relay_point_representative') {
      final r = ref.read(myRelayPointProvider).valueOrNull;
      if (r == null) {
        _showError('Créez d\'abord votre point relais.');
        return;
      }
      actorType = AgencyAttachmentActorType.relayPoint;
      actorId = r.id;
    } else {
      _showError('Votre rôle ne permet pas de rejoindre une agence.');
      return;
    }

    setState(() => _submitting = true);
    try {
      final repo = ref.read(logisticsRepositoryProvider);
      await repo.requestAgencyAttachment(
        CreateAgencyAttachmentRequest(
          actorType: actorType,
          actorId: actorId,
          code: _codeCtl.text.trim(),
        ),
      );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
              'Demande envoyée. Vous serez notifié dès qu\'elle aura été traitée.'),
          backgroundColor: AppTheme.successColor,
        ),
      );
      _codeCtl.clear();
      if (mounted) context.push(AppRoutes.myAgencyRequests);
    } catch (e) {
      if (!mounted) return;
      _showError(ApiErrorHandler.extract(
        e,
        fallback: 'Impossible d\'envoyer la demande.',
        overrides: const {
          400: 'Code invalide ou expiré.',
          404: 'Aucune agence ne correspond à ce code.',
          409: 'Vous avez déjà une demande en cours pour cette agence.',
        },
      ));
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  void _showError(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: AppTheme.errorColor,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Rejoindre une agence'),
        actions: [
          IconButton(
            tooltip: 'Mes demandes',
            icon: const Icon(Icons.history),
            onPressed: () => context.push(AppRoutes.myAgencyRequests),
          ),
        ],
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AppTheme.primaryColor.withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(14),
              ),
              child: const Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(Icons.business_center,
                      color: AppTheme.primaryLight, size: 24),
                  SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      'Saisissez le code partagé par l\'agence pour demander votre rattachement. L\'agence devra ensuite valider votre demande.',
                      style: TextStyle(
                        color: AppTheme.textLight,
                        height: 1.4,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),
            Form(
              key: _formKey,
              child: FormSection(
                title: 'Code d\'invitation',
                icon: Icons.key,
                children: [
                  FormTextField(
                    controller: _codeCtl,
                    labelText: 'Code',
                    hintText: 'Ex. AGC-1234',
                    isRequired: true,
                    textCapitalization: TextCapitalization.characters,
                    validator: (v) {
                      final value = v?.trim() ?? '';
                      if (value.isEmpty) return 'Code requis';
                      if (value.length < 4) return 'Code trop court';
                      return null;
                    },
                  ),
                ],
              ),
            ),
            const SizedBox(height: 8),
            FormSubmitButton(
              onPressed: _submit,
              isLoading: _submitting,
              icon: Icons.send,
              label: 'Envoyer la demande',
            ),
          ],
        ),
      ),
    );
  }
}
