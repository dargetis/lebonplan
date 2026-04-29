import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/providers/auth_provider.dart';
import '../../../app/router/router.dart';
import '../../../app/theme/app_theme.dart';

/// This screen serves two purposes:
/// 1. For agency_owner: generate invitation links to share
/// 2. For invitees: show pre-filled information from deep link
class InvitationScreen extends ConsumerStatefulWidget {
  const InvitationScreen({
    super.key,
    this.type,
    this.agencyName,
    this.prefilledEmail,
  });

  final String? type;
  final String? agencyName;
  final String? prefilledEmail;

  @override
  ConsumerState<InvitationScreen> createState() => _InvitationScreenState();
}

class _InvitationScreenState extends ConsumerState<InvitationScreen> {
  String _selectedType = 'transporter';
  final _emailController = TextEditingController();

  @override
  void initState() {
    super.initState();
    if (widget.type != null) {
      _selectedType = widget.type!;
    }
    if (widget.prefilledEmail != null) {
      _emailController.text = widget.prefilledEmail!;
    }
  }

  @override
  void dispose() {
    _emailController.dispose();
    super.dispose();
  }

  String _generateInvitationLink() {
    // Generate deep link for invitation
    // Format: lebonplan://invitation?type=transporter&agencyName=MyAgency&email=invitee@example.com
    final params = <String, String>{
      'type': _selectedType,
    };
    if (widget.agencyName != null) {
      params['agencyName'] = widget.agencyName!;
    }
    if (_emailController.text.trim().isNotEmpty) {
      params['email'] = _emailController.text.trim();
    }

    final queryString = params.entries.map((e) => '${e.key}=${Uri.encodeComponent(e.value)}').join('&');
    return 'lebonplan://invitation?$queryString';
  }

  void _copyLink() {
    final link = _generateInvitationLink();
    Clipboard.setData(ClipboardData(text: link));
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Lien copié !'),
        backgroundColor: AppTheme.successColor,
      ),
    );
  }

  void _shareLink() {
    // In a real app, you would use share_plus package here
    // For now, just copy to clipboard
    _copyLink();
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authProvider);
    final isAgencyOwner = authState.user?.roles.contains('agency_owner') ?? false;

    // If user is agency_owner, show generate link UI
    // Otherwise, show invitation info from deep link
    if (authState.isAuthenticated && isAgencyOwner && widget.agencyName != null) {
      return _buildGenerateInvitationUI(context);
    } else if (widget.type != null || widget.agencyName != null) {
      return _buildInviteeUI(context, authState);
    } else {
      return _buildGenerateInvitationUI(context);
    }
  }

  Widget _buildGenerateInvitationUI(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Inviter'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Icon(Icons.person_add, size: 64, color: AppTheme.primaryColor),
            const SizedBox(height: 24),
            Text(
              'Générer un lien d\'invitation',
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 8),
            Text(
              'Créez un lien pour inviter un transporteur ou un responsable de point relais à rejoindre votre agence.',
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: AppTheme.textSecondary,
                  ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 32),
            // Type selector
            Text(
              'Type d\'invitation',
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w600,
                  ),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: _TypeCard(
                    icon: Icons.local_shipping,
                    label: 'Transporteur',
                    isSelected: _selectedType == 'transporter',
                    onTap: () => setState(() => _selectedType = 'transporter'),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _TypeCard(
                    icon: Icons.store,
                    label: 'Point relais',
                    isSelected: _selectedType == 'relay_point',
                    onTap: () => setState(() => _selectedType = 'relay_point'),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 24),
            // Email (optional)
            TextField(
              controller: _emailController,
              decoration: const InputDecoration(
                labelText: 'Email (optionnel)',
                hintText: 'Pre-remplir l\'email de l\'invité',
                prefixIcon: Icon(Icons.email_outlined),
              ),
              keyboardType: TextInputType.emailAddress,
            ),
            const SizedBox(height: 32),
            // Generated link preview
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AppTheme.backgroundLight,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Lien d\'invitation:',
                    style: TextStyle(
                      fontWeight: FontWeight.w500,
                      color: AppTheme.textSecondary,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    _generateInvitationLink(),
                    style: const TextStyle(
                      fontFamily: 'monospace',
                      fontSize: 12,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),
            // Action buttons
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: _copyLink,
                    icon: const Icon(Icons.copy),
                    label: const Text('Copier'),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: ElevatedButton.icon(
                    onPressed: _shareLink,
                    icon: const Icon(Icons.share),
                    label: const Text('Partager'),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 32),
            // Instructions
            Card(
              color: AppTheme.infoColor.withValues(alpha: 0.1),
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const Icon(Icons.info_outline, color: AppTheme.infoColor),
                        const SizedBox(width: 8),
                        Text(
                          'Comment ça marche ?',
                          style: Theme.of(context).textTheme.titleSmall?.copyWith(
                                fontWeight: FontWeight.w600,
                                color: AppTheme.infoColor,
                              ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    const Text(
                      '1. Partagez le lien avec la personne à inviter\n'
                      '2. Elle crée un compte ou se connecte\n'
                      '3. Récupérez son ID utilisateur\n'
                      '4. Ajoutez-la comme transporteur ou point relais dans votre agence',
                      style: TextStyle(color: AppTheme.textSecondary),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildInviteeUI(BuildContext context, AuthState authState) {
    final typeLabel = _selectedType == 'transporter' ? 'transporteur' : 'point relais';

    return Scaffold(
      appBar: AppBar(
        title: const Text('Invitation'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Icon(Icons.mail_outline, size: 64, color: AppTheme.primaryColor),
            const SizedBox(height: 24),
            Text(
              'Vous êtes invité !',
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 8),
            if (widget.agencyName != null) ...[
              Text(
                'L\'agence "${widget.agencyName}" vous invite à rejoindre en tant que $typeLabel.',
                style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                      color: AppTheme.textSecondary,
                    ),
                textAlign: TextAlign.center,
              ),
            ],
            const SizedBox(height: 32),
            // Info card
            Card(
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  children: [
                    _InfoRow(
                      icon: Icons.business,
                      label: 'Agence',
                      value: widget.agencyName ?? 'Non spécifié',
                    ),
                    const Divider(height: 24),
                    _InfoRow(
                      icon: _selectedType == 'transporter' ? Icons.local_shipping : Icons.store,
                      label: 'Rôle',
                      value: typeLabel,
                    ),
                    if (widget.prefilledEmail != null) ...[
                      const Divider(height: 24),
                      _InfoRow(
                        icon: Icons.email,
                        label: 'Email',
                        value: widget.prefilledEmail!,
                      ),
                    ],
                  ],
                ),
              ),
            ),
            const SizedBox(height: 32),
            if (!authState.isAuthenticated) ...[
              // Not logged in - prompt to login/register
              Text(
                'Pour continuer, connectez-vous ou créez un compte',
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: AppTheme.textSecondary,
                    ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: () => context.go(AppRoutes.login),
                child: const Text('Se connecter'),
              ),
              const SizedBox(height: 12),
              OutlinedButton(
                onPressed: () => context.go(AppRoutes.register),
                child: const Text('Créer un compte'),
              ),
            ] else ...[
              // Logged in - show user ID for agency owner to add
              Card(
                color: AppTheme.successColor.withValues(alpha: 0.1),
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    children: [
                      const Icon(Icons.check_circle, color: AppTheme.successColor, size: 32),
                      const SizedBox(height: 12),
                      const Text(
                        'Vous êtes connecté !',
                        style: TextStyle(
                          fontWeight: FontWeight.w600,
                          color: AppTheme.successColor,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Votre ID utilisateur: ${authState.user?.id}',
                        style: const TextStyle(fontFamily: 'monospace'),
                      ),
                      const SizedBox(height: 8),
                      const Text(
                        'Partagez cet ID avec le gestionnaire de l\'agence pour qu\'il puisse vous ajouter.',
                        textAlign: TextAlign.center,
                        style: TextStyle(color: AppTheme.textSecondary, fontSize: 12),
                      ),
                      const SizedBox(height: 12),
                      OutlinedButton.icon(
                        onPressed: () {
                          Clipboard.setData(ClipboardData(text: authState.user?.id.toString() ?? ''));
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text('ID copié !'),
                              backgroundColor: AppTheme.successColor,
                            ),
                          );
                        },
                        icon: const Icon(Icons.copy),
                        label: const Text('Copier mon ID'),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 24),
              ElevatedButton(
                onPressed: () => context.go(AppRoutes.home),
                child: const Text('Retour à l\'accueil'),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _TypeCard extends StatelessWidget {
  const _TypeCard({
    required this.icon,
    required this.label,
    required this.isSelected,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final bool isSelected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: isSelected ? AppTheme.primaryColor.withValues(alpha: 0.1) : Colors.transparent,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: isSelected ? AppTheme.primaryColor : const Color(0xFFE2E8F0),
            width: isSelected ? 2 : 1,
          ),
        ),
        child: Column(
          children: [
            Icon(
              icon,
              color: isSelected ? AppTheme.primaryColor : AppTheme.textSecondary,
              size: 32,
            ),
            const SizedBox(height: 8),
            Text(
              label,
              style: TextStyle(
                fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
                color: isSelected ? AppTheme.primaryColor : AppTheme.textPrimary,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _InfoRow extends StatelessWidget {
  const _InfoRow({
    required this.icon,
    required this.label,
    required this.value,
  });

  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Icon(icon, color: AppTheme.textSecondary, size: 20),
        const SizedBox(width: 12),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              label,
              style: const TextStyle(
                color: AppTheme.textSecondary,
                fontSize: 12,
              ),
            ),
            Text(
              value,
              style: const TextStyle(fontWeight: FontWeight.w500),
            ),
          ],
        ),
      ],
    );
  }
}

