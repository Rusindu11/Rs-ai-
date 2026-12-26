import 'package:flutter/material.dart';

const Color kSeedColor = Color(0xFF7C4DFF);

const List<int> kAgentColors = [
  0xFF7C4DFF,
  0xFF00B894,
  0xFFE17055,
  0xFF0984E3,
  0xFFE84393,
  0xFFFDCB6E,
];

/// Kept deliberately minimal to stay compatible across recent Flutter versions.
ThemeData buildTheme(Brightness brightness) {
  final scheme = ColorScheme.fromSeed(seedColor: kSeedColor, brightness: brightness);
  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    scaffoldBackgroundColor:
        brightness == Brightness.dark ? const Color(0xFF101218) : scheme.surface,
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      ),
    ),
  );
}
