import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../providers/auth_provider.dart';
import '../router/router.dart';
import '../theme/app_theme.dart';
import '../../features/kyc/widgets/kyc_gate.dart';

class AppDrawer extends ConsumerWidget {
  const AppDrawer({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authProvider);
    final user = authState.user;
    final activeRole = authState.activeRole;
    final hasMultipleRoles = authState.hasMultipleMobileRoles;

    return Drawer(
      backgroundColor: AppTheme.surfaceDark,
      child: Column(
        children: [
          _DrawerHeader(user: user, activeRole: activeRole),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.symmetric(vertical: 8),
              children: [
                _DrawerItem(icon: Icons.home_outlined, selectedIcon: Icons.home, label: 'Accueil', route: AppRoutes.home),
                _DrawerItem(icon: Icons.qr_code_scanner_outlined, selectedIcon: Icons.qr_code_scanner, label: 'Scanner QR', route: AppRoutes.scan, requiresKyc: true),
                _DrawerItem(icon: Icons.search_outlined, selectedIcon: Icons.search, label: 'Suivi colis', route: AppRoutes.tracking),
                _DrawerItem(icon: Icons.store_mall_directory_outlined, selectedIcon: Icons.store_mall_directory, label: 'Trouver un relais', route: AppRoutes.searchRelayPoints, color: AppTheme.successColor),

                if (activeRole == 'transporter') ...[
                  const _DrawerDivider(),
                  const _DrawerSectionTitle(title: 'Transporteur'),
                  _DrawerItem(icon: Icons.route_outlined, selectedIcon: Icons.route, label: 'Mes livraisons', route: AppRoutes.myDeliveries, color: AppTheme.accentColor, requiresKyc: true),
                  _DrawerItem(icon: Icons.two_wheeler_outlined, selectedIcon: Icons.two_wheeler, label: 'Ajouter un véhicule', route: AppRoutes.becomeTransporter, color: AppTheme.accentColor),
                  _DrawerItem(icon: Icons.business_center_outlined, selectedIcon: Icons.business_center, label: 'Rejoindre une agence', route: AppRoutes.joinAgency, color: AppTheme.primaryLight),
                  _DrawerItem(icon: Icons.history_outlined, selectedIcon: Icons.history, label: 'Mes demandes', route: AppRoutes.myAgencyRequests, color: AppTheme.primaryLight),
                  _DrawerItem(icon: Icons.inventory_2_outlined, selectedIcon: Icons.inventory_2, label: 'Mes colis', route: AppRoutes.transporterMyPackages, color: AppTheme.primaryLight, requiresKyc: true),
                  _DrawerItem(icon: Icons.storefront_outlined, selectedIcon: Icons.storefront, label: 'Marketplace', route: AppRoutes.transporterMarketplace, color: AppTheme.accentColor, requiresKyc: true),
                ],

                if (activeRole == 'relay_point_representative') ...[
                  const _DrawerDivider(),
                  const _DrawerSectionTitle(title: 'Point Relais'),
                  _DrawerItem(icon: Icons.inventory_2_outlined, selectedIcon: Icons.inventory_2, label: 'Mon point relais', route: AppRoutes.myRelayPoint, color: AppTheme.successColor, requiresKyc: true),
                  _DrawerItem(icon: Icons.add_business_outlined, selectedIcon: Icons.add_business, label: 'Créer un point relais', route: AppRoutes.becomeRelayPoint, color: AppTheme.successColor),
                  _DrawerItem(icon: Icons.business_center_outlined, selectedIcon: Icons.business_center, label: 'Rejoindre une agence', route: AppRoutes.joinAgency, color: AppTheme.primaryLight),
                  _DrawerItem(icon: Icons.history_outlined, selectedIcon: Icons.history, label: 'Mes demandes', route: AppRoutes.myAgencyRequests, color: AppTheme.primaryLight),
                ],

                if (activeRole == 'agency_owner') ...[
                  const _DrawerDivider(),
                  const _DrawerSectionTitle(title: 'Mon Agence'),
                  _DrawerItem(icon: Icons.business_outlined, selectedIcon: Icons.business, label: 'Mon agence', route: AppRoutes.myAgency, color: AppTheme.primaryLight),
                  _DrawerItem(icon: Icons.local_shipping_outlined, selectedIcon: Icons.local_shipping, label: 'Transporteurs', route: AppRoutes.agencyTransporters, color: AppTheme.primaryLight),
                  _DrawerItem(icon: Icons.store_outlined, selectedIcon: Icons.store, label: 'Points relais', route: AppRoutes.agencyRelayPoints, color: AppTheme.primaryLight),
                  _DrawerItem(icon: Icons.qr_code_2_outlined, selectedIcon: Icons.qr_code_2, label: 'Code d\'invitation', route: AppRoutes.agencyInvitationCode, color: AppTheme.warningColor),
                  _DrawerItem(icon: Icons.inbox_outlined, selectedIcon: Icons.inbox, label: 'Demandes reçues', route: AppRoutes.agencyAttachmentInbox, color: AppTheme.primaryLight),
                  _DrawerItem(icon: Icons.local_shipping_outlined, selectedIcon: Icons.local_shipping, label: 'Livraisons agence', route: AppRoutes.agencyDeliveries, color: AppTheme.warningColor),
                  _DrawerItem(icon: Icons.swap_horiz_outlined, selectedIcon: Icons.swap_horiz, label: 'Transport relay-to-relay', route: AppRoutes.agencyTransportTasks, color: AppTheme.successColor),
                ],

                const _DrawerDivider(),
                _DrawerItem(icon: Icons.person_outline, selectedIcon: Icons.person, label: 'Mon profil', route: AppRoutes.profile),
              ],
            ),
          ),
          Container(
            padding: const EdgeInsets.all(16),
            decoration: const BoxDecoration(border: Border(top: BorderSide(color: AppTheme.dividerDark))),
            child: Column(children: [
              if (hasMultipleRoles) ...[
                SizedBox(
                  width: double.infinity,
                  child: OutlinedButton.icon(
                    onPressed: () {
                      Navigator.pop(context);
                      ref.read(authProvider.notifier).requestRoleSelection();
                    },
                    icon: const Icon(Icons.swap_horiz, size: 20),
                    label: const Text('Changer de rôle'),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: AppTheme.primaryLight,
                      side: BorderSide(color: AppTheme.primaryLight.withValues(alpha: 0.5)),
                      padding: const EdgeInsets.symmetric(vertical: 12),
                    ),
                  ),
                ),
                const SizedBox(height: 8),
              ],
              _LogoutButton(),
            ]),
          ),
        ],
      ),
    );
  }
}

class _DrawerHeader extends StatelessWidget {
  const _DrawerHeader({this.user, this.activeRole});
  final dynamic user;
  final String? activeRole;

  @override
  Widget build(BuildContext context) {
    final email = user?.email ?? 'Utilisateur';
    final initial = email.isNotEmpty ? email[0].toUpperCase() : 'U';

    return Container(
      width: double.infinity,
      padding: EdgeInsets.only(top: MediaQuery.of(context).padding.top + 20, left: 20, right: 20, bottom: 20),
      decoration: const BoxDecoration(
        gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [AppTheme.primaryColor, AppTheme.primaryDark]),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Container(
          width: 64, height: 64,
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.2),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: Colors.white.withValues(alpha: 0.3), width: 2),
          ),
          child: Center(child: Text(initial, style: const TextStyle(fontSize: 28, fontWeight: FontWeight.bold, color: Colors.white))),
        ),
        const SizedBox(height: 16),
        Text(email, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600, color: Colors.white), maxLines: 1, overflow: TextOverflow.ellipsis),
        const SizedBox(height: 8),
        if (activeRole != null && activeRole!.isNotEmpty)
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(color: AppTheme.accentColor, borderRadius: BorderRadius.circular(6)),
            child: Text(_formatRole(activeRole!), style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: AppTheme.secondaryColor)),
          ),
      ]),
    );
  }

  String _formatRole(String role) {
    switch (role) {
      case 'agency_owner': return 'Propriétaire d\'agence';
      case 'transporter': return 'Transporteur';
      case 'relay_point_representative': return 'Point relais';
      case 'admin': return 'Administrateur';
      default: return role;
    }
  }
}

class _DrawerDivider extends StatelessWidget {
  const _DrawerDivider();
  @override
  Widget build(BuildContext context) => const Padding(padding: EdgeInsets.symmetric(horizontal: 16, vertical: 8), child: Divider(color: AppTheme.dividerDark, height: 1));
}

class _DrawerSectionTitle extends StatelessWidget {
  const _DrawerSectionTitle({required this.title});
  final String title;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(20, 12, 20, 8),
    child: Text(title.toUpperCase(), style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: AppTheme.textLightSecondary, letterSpacing: 1.5)),
  );
}

class _DrawerItem extends ConsumerWidget {
  const _DrawerItem({
    required this.icon,
    required this.selectedIcon,
    required this.label,
    required this.route,
    this.color,
    this.requiresKyc = false,
  });
  final IconData icon;
  final IconData selectedIcon;
  final String label;
  final String route;
  final Color? color;
  final bool requiresKyc;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final currentRoute = GoRouterState.of(context).uri.path;
    final isSelected = currentRoute == route;
    final itemColor = color ?? AppTheme.textLight;

    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 2),
      decoration: BoxDecoration(
        color: isSelected ? (color ?? AppTheme.primaryColor).withValues(alpha: 0.15) : null,
        borderRadius: BorderRadius.circular(12),
      ),
      child: ListTile(
        dense: true,
        leading: Icon(isSelected ? selectedIcon : icon, color: isSelected ? itemColor : AppTheme.textLightSecondary, size: 22),
        title: Text(label, style: TextStyle(fontSize: 14, fontWeight: isSelected ? FontWeight.w600 : FontWeight.w500, color: isSelected ? itemColor : AppTheme.textLight)),
        onTap: () async {
          Navigator.pop(context);
          if (isSelected) return;
          if (requiresKyc) {
            if (!await KycGate.ensure(context, ref)) return;
          }
          if (context.mounted) context.go(route);
        },
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
    );
  }
}

class _LogoutButton extends ConsumerWidget {
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return SizedBox(
      width: double.infinity,
      child: ElevatedButton.icon(
        onPressed: () async {
          Navigator.pop(context);
          await ref.read(authProvider.notifier).logout();
        },
        icon: const Icon(Icons.logout, size: 20),
        label: const Text('Déconnexion'),
        style: ElevatedButton.styleFrom(
          backgroundColor: AppTheme.errorColor.withValues(alpha: 0.15),
          foregroundColor: AppTheme.errorColor,
          padding: const EdgeInsets.symmetric(vertical: 12),
          elevation: 0,
        ),
      ),
    );
  }
}
