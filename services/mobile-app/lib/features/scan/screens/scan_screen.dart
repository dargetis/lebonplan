import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import '../../../app/api/dio_client.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/models/scan.dart';
import '../../../app/theme/app_theme.dart';

class ScanScreen extends ConsumerStatefulWidget {
  const ScanScreen({super.key});

  @override
  ConsumerState<ScanScreen> createState() => _ScanScreenState();
}

class _ScanScreenState extends ConsumerState<ScanScreen> {
  MobileScannerController? _controller;
  bool _isProcessing = false;
  final _manualCodeController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _controller = MobileScannerController(
      detectionSpeed: DetectionSpeed.normal,
      facing: CameraFacing.back,
    );
  }

  @override
  void dispose() {
    _controller?.dispose();
    _manualCodeController.dispose();
    super.dispose();
  }

  // ── QR scan ──

  Future<void> _onDetect(BarcodeCapture capture) async {
    if (_isProcessing) return;

    final barcode = capture.barcodes.firstOrNull;
    if (barcode == null || barcode.rawValue == null) return;

    setState(() => _isProcessing = true);

    try {
      final repo = ref.read(logisticsRepositoryProvider);
      final result = await repo.scanQRCode(
        ScanQRCodeRequest(qrCode: barcode.rawValue!, location: 'Mobile App'),
      );

      if (mounted) {
        setState(() => _isProcessing = false);
        _controller?.stop();
        _showResultDialog(result);
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isProcessing = false);
        _controller?.stop();
        _showErrorDialog(
          'Erreur de scan',
          _extractErrorMessage(e),
        );
      }
    }
  }

  // ── Manual entry ──

  void _showManualEntryDialog() {
    _controller?.stop();
    _manualCodeController.clear();

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Row(
          children: [
            Icon(Icons.keyboard, color: AppTheme.primaryColor),
            SizedBox(width: 12),
            Expanded(
              child: Text('Saisie manuelle', overflow: TextOverflow.ellipsis),
            ),
          ],
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Entrez le code de tracking du colis',
              style: TextStyle(color: AppTheme.textLightSecondary),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _manualCodeController,
              autofocus: true,
              style: const TextStyle(
                color: AppTheme.textLight,
                fontFamily: 'monospace',
                letterSpacing: 1.2,
              ),
              textCapitalization: TextCapitalization.characters,
              decoration: InputDecoration(
                hintText: 'LBP-YYYYMMDD-XXXXXX',
                prefixIcon: const Icon(Icons.local_shipping_outlined),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              onSubmitted: (_) {
                Navigator.pop(ctx);
                _processManualCode();
              },
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () {
              Navigator.pop(ctx);
              _resumeScanning();
            },
            child: const Text('Annuler'),
          ),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(ctx);
              _processManualCode();
            },
            child: const Text('Valider'),
          ),
        ],
      ),
    );
  }

  Future<void> _processManualCode() async {
    final code = _manualCodeController.text
        .trim()
        .toUpperCase()
        .replaceAll(' ', '')
        .replaceAll('_', '-');

    if (code.isEmpty) {
      _resumeScanning();
      return;
    }

    setState(() => _isProcessing = true);

    try {
      final repo = ref.read(logisticsRepositoryProvider);
      final result = await repo.manualScan(
        trackingCode: code,
        location: 'Saisie manuelle - Mobile App',
      );

      if (mounted) {
        setState(() => _isProcessing = false);
        _showResultDialog(result);
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isProcessing = false);
        _showErrorDialog(
          'Échec du scan manuel',
          _extractErrorMessage(e),
          code: code,
        );
      }
    }
  }

  // ── Dialogs ──

  void _showResultDialog(ScanQRCodeResponse result) {
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        icon: Icon(
          result.success ? Icons.check_circle : Icons.error,
          color: result.success ? AppTheme.successColor : AppTheme.errorColor,
          size: 48,
        ),
        title: Text(result.success ? 'Succès !' : 'Erreur'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(result.message ?? 'Scan effectué'),
            const SizedBox(height: 16),
            _infoChip(Icons.qr_code, result.trackingCode),
            if (result.currentStep?.description != null) ...[
              const SizedBox(height: 8),
              _infoChip(Icons.check, result.currentStep!.description!),
            ],
            if (result.nextStep?.description != null) ...[
              const SizedBox(height: 8),
              _infoChip(Icons.arrow_forward, result.nextStep!.description!),
            ],
          ],
        ),
        actions: [
          TextButton(
            onPressed: () {
              Navigator.pop(ctx);
              _resumeScanning();
            },
            child: const Text('Scanner un autre'),
          ),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(ctx);
              context.pop();
            },
            child: const Text('Terminer'),
          ),
        ],
      ),
    );
  }

  void _showErrorDialog(String title, String message, {String? code}) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        icon: const Icon(Icons.error_outline, color: AppTheme.errorColor, size: 48),
        title: Text(title),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(message),
            if (code != null) ...[
              const SizedBox(height: 12),
              _infoChip(Icons.local_shipping_outlined, code),
            ],
          ],
        ),
        actions: [
          TextButton(
            onPressed: () {
              Navigator.pop(ctx);
              _resumeScanning();
            },
            child: const Text('Fermer'),
          ),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(ctx);
              _showManualEntryDialog();
            },
            child: const Text('Réessayer'),
          ),
        ],
      ),
    );
  }

  Widget _infoChip(IconData icon, String text) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: AppTheme.surfaceDark,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        children: [
          Icon(icon, size: 16, color: AppTheme.textLightSecondary),
          const SizedBox(width: 8),
          Flexible(
            child: Text(
              text,
              style: const TextStyle(
                fontSize: 13,
                color: AppTheme.textLightSecondary,
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ── Helpers ──

  void _resumeScanning() {
    _controller?.start();
  }

  String _extractErrorMessage(Object error) {
    if (error is DioException) {
      if (error.error is ApiException) {
        final msg = (error.error as ApiException).message.trim();
        if (msg.isNotEmpty) return msg;
      }
      final data = error.response?.data;
      if (data is Map<String, dynamic>) {
        final message = data['message'];
        if (message is String && message.trim().isNotEmpty) return message;
        if (message is List && message.isNotEmpty) {
          return message.map((e) => e.toString()).join(', ');
        }
      }
      final code = error.response?.statusCode;
      if (code == 404) return 'Colis non trouvé pour ce code.';
      if (code == 403) return 'Vous n\'êtes pas autorisé à scanner ce colis.';
    }
    return 'Erreur inattendue. Vérifiez le code et réessayez.';
  }

  // ── Build ──

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Scanner un colis'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
        actions: [
          IconButton(
            icon: Icon(
              _controller?.torchEnabled == true
                  ? Icons.flash_on
                  : Icons.flash_off,
            ),
            onPressed: () => _controller?.toggleTorch(),
          ),
          IconButton(
            icon: const Icon(Icons.flip_camera_ios),
            onPressed: () => _controller?.switchCamera(),
          ),
        ],
      ),
      body: Stack(
        fit: StackFit.expand,
        children: [
          // Camera
          MobileScanner(
            controller: _controller,
            onDetect: _onDetect,
          ),

          // Overlay with cutout
          CustomPaint(
            painter: _ScanOverlayPainter(
              borderColor: AppTheme.primaryColor,
              overlayColor: Colors.black54,
            ),
            child: const SizedBox.expand(),
          ),

          // Loading
          if (_isProcessing)
            Container(
              color: Colors.black54,
              child: const Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    CircularProgressIndicator(color: Colors.white),
                    SizedBox(height: 16),
                    Text(
                      'Traitement en cours...',
                      style: TextStyle(color: Colors.white, fontSize: 16),
                    ),
                  ],
                ),
              ),
            ),

          // Bottom controls
          Positioned(
            bottom: 0,
            left: 0,
            right: 0,
            child: Container(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [
                    Colors.transparent,
                    Colors.black.withValues(alpha: 0.85),
                  ],
                ),
              ),
              padding: const EdgeInsets.fromLTRB(24, 48, 24, 32),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.qr_code_2, size: 28, color: Colors.white70),
                  const SizedBox(height: 8),
                  const Text(
                    'Placez le QR code dans le cadre',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 15,
                      fontWeight: FontWeight.w500,
                    ),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 4),
                  const Text(
                    'Le scan se fera automatiquement',
                    style: TextStyle(color: Colors.white54, fontSize: 13),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 16),
                  SizedBox(
                    width: double.infinity,
                    height: 48,
                    child: OutlinedButton.icon(
                      onPressed: _isProcessing ? null : _showManualEntryDialog,
                      icon: const Icon(Icons.keyboard, size: 20),
                      label: const Text('Saisir le code manuellement'),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: Colors.white,
                        side: const BorderSide(color: Colors.white38),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Draws a dark overlay with a rounded-rect cutout in the center.
class _ScanOverlayPainter extends CustomPainter {
  _ScanOverlayPainter({
    required this.borderColor,
    required this.overlayColor,
  });

  final Color borderColor;
  final Color overlayColor;

  @override
  void paint(Canvas canvas, Size size) {
    final scanSize = size.width * 0.7;
    final left = (size.width - scanSize) / 2;
    final top = (size.height - scanSize) / 2 - 40;
    final scanRect = RRect.fromRectAndRadius(
      Rect.fromLTWH(left, top, scanSize, scanSize),
      const Radius.circular(16),
    );

    // Dark overlay with cutout
    final overlayPath = Path()
      ..addRect(Rect.fromLTWH(0, 0, size.width, size.height))
      ..addRRect(scanRect)
      ..fillType = PathFillType.evenOdd;

    canvas.drawPath(
      overlayPath,
      Paint()..color = overlayColor,
    );

    // Border around cutout
    canvas.drawRRect(
      scanRect,
      Paint()
        ..color = borderColor
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3,
    );

    // Corner accents
    const cornerLen = 28.0;
    const cornerWeight = 5.0;
    final accentPaint = Paint()
      ..color = borderColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = cornerWeight
      ..strokeCap = StrokeCap.round;

    final rect = scanRect.outerRect;

    // Top-left
    canvas.drawLine(Offset(rect.left, rect.top + 16), Offset(rect.left, rect.top + 16 + cornerLen), accentPaint);
    canvas.drawLine(Offset(rect.left + 16, rect.top), Offset(rect.left + 16 + cornerLen, rect.top), accentPaint);
    // Top-right
    canvas.drawLine(Offset(rect.right, rect.top + 16), Offset(rect.right, rect.top + 16 + cornerLen), accentPaint);
    canvas.drawLine(Offset(rect.right - 16, rect.top), Offset(rect.right - 16 - cornerLen, rect.top), accentPaint);
    // Bottom-left
    canvas.drawLine(Offset(rect.left, rect.bottom - 16), Offset(rect.left, rect.bottom - 16 - cornerLen), accentPaint);
    canvas.drawLine(Offset(rect.left + 16, rect.bottom), Offset(rect.left + 16 + cornerLen, rect.bottom), accentPaint);
    // Bottom-right
    canvas.drawLine(Offset(rect.right, rect.bottom - 16), Offset(rect.right, rect.bottom - 16 - cornerLen), accentPaint);
    canvas.drawLine(Offset(rect.right - 16, rect.bottom), Offset(rect.right - 16 - cornerLen, rect.bottom), accentPaint);
  }

  @override
  bool shouldRepaint(covariant _ScanOverlayPainter oldDelegate) =>
      borderColor != oldDelegate.borderColor ||
      overlayColor != oldDelegate.overlayColor;
}
