import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Colors } from '../../constants/colors';
import { REPORT_REASONS, ReportReason } from '../../services/reports.service';

interface Props {
  visible: boolean;
  title: string;
  onClose: () => void;
  onSubmit: (reason: ReportReason, description: string) => Promise<void>;
}

export function ReportModal({ visible, title, onClose, onSubmit }: Props) {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const reset = () => {
    setReason(null);
    setDescription('');
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSubmit = async () => {
    if (!reason || submitting) return;
    setSubmitting(true);
    try {
      await onSubmit(reason, description.trim());
      reset();
    } catch {
      // error handled by caller
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView style={s.overlay} behavior="padding">
        <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={handleClose} />
        <View style={s.sheet}>
          <View style={s.handle} />
          <Text style={s.title}>{title}</Text>
          <Text style={s.subtitle}>¿Por qué haces este reporte?</Text>

          {REPORT_REASONS.map(r => (
            <TouchableOpacity
              key={r.value}
              style={s.option}
              onPress={() => setReason(r.value)}
              activeOpacity={0.75}
            >
              <View style={[s.radio, reason === r.value && s.radioActive]}>
                {reason === r.value ? <View style={s.radioDot} /> : null}
              </View>
              <Text style={[s.optionText, reason === r.value && s.optionTextActive]}>
                {r.label}
              </Text>
            </TouchableOpacity>
          ))}

          <View style={s.inputWrap}>
            <Text style={s.inputLabel}>Detalles adicionales</Text>
            <TextInput
              style={s.input}
              placeholder="Describe el problema con más detalle (opcional)"
              placeholderTextColor={Colors.textLight}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          <View style={s.btnRow}>
            <TouchableOpacity style={s.cancelBtn} onPress={handleClose}>
              <Text style={s.cancelText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.submitBtn, (!reason || submitting) && s.submitDisabled]}
              onPress={handleSubmit}
              disabled={!reason || submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={s.submitText}>Enviar reporte</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    gap: 12,
  },
  handle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: 4,
  },
  title: { fontSize: 17, fontWeight: '800', color: Colors.textPrimary, textAlign: 'center' },
  subtitle: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center' },
  option: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 11, paddingHorizontal: 4,
    borderBottomWidth: 1, borderBottomColor: Colors.divider,
  },
  radio: {
    width: 20, height: 20, borderRadius: 10,
    borderWidth: 2, borderColor: Colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  radioActive: { borderColor: Colors.primaryMid },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.primaryMid },
  optionText: { flex: 1, fontSize: 14, color: Colors.textPrimary },
  optionTextActive: { fontWeight: '700', color: Colors.primaryMid },
  inputWrap: { gap: 5 },
  inputLabel: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  input: {
    height: 80,
    backgroundColor: Colors.background,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingTop: 10,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  btnRow: { flexDirection: 'row', gap: 12, marginTop: 4 },
  cancelBtn: {
    flex: 1, height: 48, borderRadius: 12,
    borderWidth: 1.5, borderColor: Colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  cancelText: { fontSize: 15, fontWeight: '600', color: Colors.textSecondary },
  submitBtn: {
    flex: 1, height: 48, borderRadius: 12,
    backgroundColor: '#E53935',
    alignItems: 'center', justifyContent: 'center',
  },
  submitDisabled: { opacity: 0.5 },
  submitText: { fontSize: 15, fontWeight: '700', color: '#fff' },
});
