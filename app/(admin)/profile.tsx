import React, {useCallback, useEffect, useState} from 'react';
import {
    View,
    Text,
    StyleSheet,
    StatusBar,
    ScrollView,
    TouchableOpacity,
    Alert,
    KeyboardAvoidingView,
    Platform,
    Dimensions,
    Modal,
    TextInput,
    ActivityIndicator,
    Image,
} from 'react-native';
import {router, useFocusEffect} from 'expo-router';
import {LinearGradient} from 'expo-linear-gradient';
import {Ionicons} from '@expo/vector-icons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import {Colors} from '../../src/constants/colors';
import {ImagePickerSheet} from '../../src/components/ui/ImagePickerSheet';
import {useAuthStore, UserStoreInfo} from '../../src/store/authStore';
import {productsService} from '../../src/services/products.service';
import {usersService} from '../../src/services/users.service';
import {useAdminNotifications} from '../../src/hooks/useAdminNotifications';
import {StoreInfo} from '../../src/services/stores.service';
import {StoreEditModal} from '../../src/components/store/StoreEditModal';
import {useContext} from 'react';
import {FavoritesContext} from '../../src/context/FavoritesContext';
import {formatMemberSince} from '../../src/utils/formatDate';
import {useAuth, hydrateUserProfile} from '../../src/hooks/useAuth';

const {width} = Dimensions.get('window');
const ADMIN_BG = Colors.tabBarBg;
const ADMIN_ACCENT = Colors.accent;

function AdminActionBtn({
                            icon,
                            label,
                            subtitle,
                            onPress,
                            badge,
                        }: {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    subtitle: string;
    onPress: () => void;
    badge?: number;
}) {
    return (
        <TouchableOpacity style={styles.adminBtn} onPress={onPress} activeOpacity={0.8}>
            <View style={styles.adminBtnIcon}>
                <Ionicons name={icon} size={22} color={ADMIN_BG}/>
            </View>
            <View style={styles.adminBtnContent}>
                <Text style={styles.adminBtnLabel}>{label}</Text>
                <Text style={styles.adminBtnSub}>{subtitle}</Text>
            </View>
            {badge ? (
                <View style={styles.adminBtnBadge}>
                    <Text style={styles.adminBtnBadgeText}>{badge}</Text>
                </View>
            ) : (
                <Ionicons name="chevron-forward" size={18} color={ADMIN_ACCENT}/>
            )}
        </TouchableOpacity>
    );
}

export default function AdminProfileScreen() {
    const insets = useSafeAreaInsets();
    const {user, updateUser} = useAuthStore();
    const {logout} = useAuth();
    const [productCount, setProductCount] = useState<number | string>('…');
    const {count: favCount} = useContext(FavoritesContext);

    // Single centralized hook — shared query keys deduplicate network calls.
    // Suggestions badge updates reactively when the Suggestions screen is visited.
    const {
        pendingRequests: pendingCount,
        pendingReports: pendingReportsCount,
        newSuggestions: newSuggestionsCount,
    } = useAdminNotifications();

    const [editVisible, setEditVisible] = useState(false);
    const [editName, setEditName] = useState('');
    const [editEmail, setEditEmail] = useState('');
    const [editPhone, setEditPhone] = useState('');
    const [editAvatar, setEditAvatar] = useState<ImagePicker.ImagePickerAsset | null>(null);
    const [removeAvatar, setRemoveAvatar] = useState(false);
    const [saving, setSaving] = useState(false);
    const [showPickerSheet, setShowPickerSheet] = useState(false);
    const [storeEditVisible, setStoreEditVisible] = useState(false);

    const openEdit = () => {
        setEditName(user?.name ?? '');
        setEditEmail(user?.email ?? '');
        setEditPhone(user?.phone ?? '');
        setEditAvatar(null);
        setRemoveAvatar(false);
        setEditVisible(true);
    };

    const handleStoreSaved = (storeInfo: StoreInfo) => {
        updateUser({storeInfo: storeInfo as UserStoreInfo});
    };

    const pickAvatar = () => setShowPickerSheet(true);

    const handlePickGallery = async () => {
        setShowPickerSheet(false);
        const {status} = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permiso necesario', 'Permitir acceso a la galería para cambiar la foto.');
            return;
        }
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            quality: 0.85,
        });
        if (!result.canceled && result.assets[0]) setEditAvatar(result.assets[0]);
    };

    const handlePickCamera = async () => {
        setShowPickerSheet(false);
        const {status} = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permiso necesario', 'Permitir acceso a la cámara para tomar una foto.');
            return;
        }
        const result = await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            quality: 0.85,
        });
        if (!result.canceled && result.assets[0]) setEditAvatar(result.assets[0]);
    };

    const handleSaveProfile = async () => {
        if (!editName.trim()) {
            Alert.alert('Error', 'El nombre no puede estar vacío.');
            return;
        }
        setSaving(true);
        try {
            const updated = await usersService.updateMe({
                name: editName.trim(),
                email: editEmail.trim() || undefined,
                phone: editPhone.trim() || undefined,
                removeAvatar: removeAvatar || undefined,
                avatarUri: removeAvatar ? undefined : editAvatar?.uri,
                avatarType: editAvatar?.mimeType ?? undefined,
                avatarName: editAvatar?.fileName ?? 'avatar.jpg',
            });
            updateUser({name: updated.name, email: updated.email, avatar: updated.avatar, phone: updated.phone});
            setEditVisible(false);
            Alert.alert('¡Perfil actualizado!', 'Los cambios se guardaron correctamente.');
        } catch {
            Alert.alert('Error', 'No se pudo guardar. Intenta de nuevo.');
        } finally {
            setSaving(false);
        }
    };

    useEffect(() => {
        hydrateUserProfile(updateUser);
    }, []);

    useFocusEffect(useCallback(() => {
        productsService
            .getMine()
            .then(res => setProductCount(res.total ?? res.products?.length ?? 0))
            .catch(() => setProductCount('—'));
    }, []));

    const handleLogout = () => {
        Alert.alert(
            'Cerrar sesión',
            '¿Estás seguro de que quieres cerrar sesión?',
            [
                {text: 'Cancelar', style: 'cancel'},
                {text: 'Cerrar sesión', style: 'destructive', onPress: logout},
            ],
        );
    };

    const initials = user?.name
        ? user.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
        : 'A';
    const memberSince = formatMemberSince(user?.createdAt);

    return (
        <View style={[styles.container, {paddingTop: insets.top}]}>
            <StatusBar backgroundColor={ADMIN_BG} barStyle="light-content"/>

            {storeEditVisible ? (
                <StoreEditModal
                    initialData={user?.storeInfo}
                    onClose={() => setStoreEditVisible(false)}
                    onSaved={handleStoreSaved}
                />
            ) : null}

            {/* Personal profile edit modal */}
            <Modal visible={editVisible} animationType="slide" transparent onRequestClose={() => setEditVisible(false)}>
                <KeyboardAvoidingView style={styles.modalOverlay}
                                      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
                    <ImagePickerSheet
                        visible={showPickerSheet}
                        title="Foto de perfil"
                        onGallery={handlePickGallery}
                        onCamera={handlePickCamera}
                        onClose={() => setShowPickerSheet(false)}
                    />
                    <View style={styles.modalSheet}>
                        <View style={styles.modalHandle}/>
                        <Text style={styles.modalTitle}>Editar perfil</Text>

                        <TouchableOpacity style={styles.avatarPicker} onPress={pickAvatar} activeOpacity={0.8}>
                            {!removeAvatar && (editAvatar ? editAvatar.uri : user?.avatar) ? (
                                <Image source={{uri: editAvatar ? editAvatar.uri : user!.avatar!}}
                                       style={styles.avatarPickerImg}/>
                            ) : (
                                <View style={styles.avatarPickerPlaceholder}>
                                    <Text style={styles.avatarPickerInitials}>{initials}</Text>
                                </View>
                            )}
                            <View style={styles.avatarPickerBadge}>
                                <Ionicons name="camera" size={14} color={Colors.white}/>
                            </View>
                        </TouchableOpacity>
                        <Text style={styles.avatarPickerHint}>Toca para cambiar la foto</Text>
                        {(user?.avatar || editAvatar) && !removeAvatar ? (
                            <TouchableOpacity onPress={() => {
                                setEditAvatar(null);
                                setRemoveAvatar(true);
                            }} style={styles.removeAvatarBtn}>
                                <Ionicons name="trash-outline" size={13} color={Colors.error}/>
                                <Text style={styles.removeAvatarText}>Eliminar foto</Text>
                            </TouchableOpacity>
                        ) : null}

                        <Text style={styles.inputLabel}>Nombre</Text>
                        <TextInput
                            style={styles.inputField}
                            value={editName}
                            onChangeText={setEditName}
                            placeholder="Tu nombre"
                            placeholderTextColor={Colors.textLight}
                            autoCapitalize="words"
                            maxLength={60}
                        />

                        <Text style={styles.inputLabel}>Email</Text>
                        <TextInput
                            style={styles.inputField}
                            value={editEmail}
                            onChangeText={setEditEmail}
                            placeholder="tu@email.com"
                            placeholderTextColor={Colors.textLight}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            maxLength={100}
                        />

                        <Text style={styles.inputLabel}>Número de teléfono (WhatsApp)</Text>
                        <TextInput
                            style={styles.inputField}
                            value={editPhone}
                            onChangeText={setEditPhone}
                            placeholder="Ej: 5491112345678"
                            placeholderTextColor={Colors.textLight}
                            keyboardType="phone-pad"
                            maxLength={20}
                        />

                        <View style={styles.modalBtnRow}>
                            <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setEditVisible(false)}
                                              disabled={saving}>
                                <Text style={styles.modalCancelText}>Cancelar</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.modalSaveBtn, saving && {opacity: 0.6}]}
                                              onPress={handleSaveProfile} disabled={saving}>
                                {saving ? (
                                    <ActivityIndicator size="small" color={ADMIN_BG}/>
                                ) : (
                                    <Text style={styles.modalSaveText}>Guardar</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.homeBtn}
                    onPress={() => router.navigate('/(admin)/home' as any)}
                    hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
                >
                    <Ionicons name="home-outline" size={22} color={Colors.white}/>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Mi Perfil</Text>
                <View style={styles.homeBtn}/>
            </View>

            <KeyboardAvoidingView behavior="padding" style={{flex: 1}}>
                <ScrollView
                    contentContainerStyle={[styles.scroll, {paddingBottom: insets.bottom + 90}]}
                    showsVerticalScrollIndicator={false}
                >
                    {/* Cuenta pausada banner */}
                    {(user?.sellerStatus === 'paused' || user?.isActive === false) ? (
                        <View style={styles.pausedBanner}>
                            <Ionicons name="alert-circle-outline" size={18} color="#791F1F"/>
                            <Text style={styles.pausedText}>Tu cuenta fue pausada. Contacta al administrador.</Text>
                        </View>
                    ) : null}

                    {/* Avatar section */}
                    <LinearGradient colors={Colors.headerGradient} start={{x: 0, y: 0}} end={{x: 1, y: 1}}
                                    style={styles.avatarSection}>
                        <TouchableOpacity style={styles.avatarRing} onPress={openEdit} activeOpacity={0.85}>
                            {user?.avatar ? (
                                <Image source={{uri: user.avatar}} style={styles.avatar}/>
                            ) : (
                                <View style={styles.avatarPlaceholder}>
                                    <Text style={styles.avatarText}>{initials}</Text>
                                </View>
                            )}
                            <View style={styles.avatarEditBadge}>
                                <Ionicons name="pencil" size={18} color={ADMIN_BG}/>
                            </View>
                        </TouchableOpacity>
                        <Text style={styles.userName}>{user?.name ?? 'Administrador'}</Text>
                        <Text style={styles.userEmail}>{user?.email ?? ''}</Text>
                        <View style={styles.roleBadge}>
                            <Ionicons name="shield-checkmark-outline" size={12} color={ADMIN_ACCENT}/>
                            <Text style={styles.roleText}>Administrador</Text>
                        </View>
                        {memberSince ? (
                            <Text style={styles.memberSince}>Miembro desde {memberSince}</Text>
                        ) : null}
                    </LinearGradient>

                    {/* Stats strip */}
                    <View style={styles.statsRow}>
                        <View style={styles.statItem}>
                            <Text style={styles.statValue}>{productCount}</Text>
                            <Text style={styles.statLabel}>Mis productos</Text>
                        </View>
                        <View style={styles.statDivider}/>
                        <View style={styles.statItem}>
                            <Text style={styles.statValue}>{favCount}</Text>
                            <Text style={styles.statLabel}>Favoritos</Text>
                        </View>
                    </View>

                    {/* Mi tienda */}
                    <Text style={styles.sectionTitle}>Mi tienda</Text>
                    <TouchableOpacity
                        style={styles.tiendaCard}
                        activeOpacity={0.8}
                        onPress={() => setStoreEditVisible(true)}
                    >
                        <View style={styles.tiendaIconWrap}>
                            <Ionicons name="storefront-outline" size={22} color={ADMIN_BG}/>
                        </View>
                        <View style={styles.tiendaContent}>
                            <Text style={styles.tiendaLabel}>Tienda</Text>
                            <Text style={styles.tiendaName} numberOfLines={1}>
                                {user?.storeInfo?.storeName ?? user?.name ?? 'Mi tienda'}
                            </Text>
                            {user?.storeInfo?.whatsappNumber ? (
                                <Text style={styles.tiendaSub}>WA: {user.storeInfo.whatsappNumber}</Text>
                            ) : (
                                <Text style={styles.tiendaSub}>Toca para configurar tu tienda</Text>
                            )}
                        </View>
                        <Ionicons name="pencil-outline" size={22} color={ADMIN_ACCENT}/>
                    </TouchableOpacity>
                    <View style={styles.storeQuickActions}>
                        <TouchableOpacity
                            style={styles.storeQuickBtn}
                            onPress={() => router.push(`/store/${user?.id}` as any)}
                            activeOpacity={0.8}
                        >
                            <Ionicons name="eye-outline" size={15} color={ADMIN_BG}/>
                            <Text style={styles.storeQuickBtnText}>Ver tienda</Text>
                        </TouchableOpacity>
                        <View style={styles.storeQuickDivider}/>
                        <TouchableOpacity
                            style={styles.storeQuickBtn}
                            onPress={() => router.push(`/store-catalogs/${user?.id}` as any)}
                            activeOpacity={0.8}
                        >
                            <Ionicons name="albums-outline" size={15} color={ADMIN_BG}/>
                            <Text style={styles.storeQuickBtnText}>Ver catálogos</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Cuenta */}
                    <Text style={styles.sectionTitle}>Cuenta</Text>
                    <View style={styles.adminPanel}>
                        <AdminActionBtn
                            icon="cube-outline"
                            label="Mis productos"
                            subtitle="Ver y gestionar tus productos publicados"
                            onPress={() => router.push('/(admin)/my-products' as any)}
                        />
                        <View style={styles.panelDivider}/>
                        <AdminActionBtn
                            icon="heart-outline"
                            label="Favoritos"
                            subtitle="Productos que guardaste"
                            onPress={() => router.push('/(admin)/favorites' as any)}
                        />
                    </View>

                    {/* Panel de Administración */}
                    <Text style={styles.sectionTitle}>Panel de Administración</Text>
                    <View style={styles.adminPanel}>
                        <AdminActionBtn
                            icon="bar-chart-outline"
                            label="Estadísticas"
                            subtitle="Resumen general de la plataforma"
                            onPress={() => router.push('/(admin)/stats' as any)}
                        />
                        <View style={styles.panelDivider}/>
                        <AdminActionBtn
                            icon="document-text-outline"
                            label="Solicitudes de vendedor"
                            subtitle="Revisa y gestiona solicitudes pendientes"
                            onPress={() => router.push('/(admin)/requests')}
                            badge={pendingCount > 0 ? pendingCount : undefined}
                        />
                        <View style={styles.panelDivider}/>
                        <AdminActionBtn
                            icon="pricetag-outline"
                            label="Administrar marcas"
                            subtitle="Agrega, edita y elimina marcas"
                            onPress={() => router.push('/(admin)/brands')}
                        />
                        <View style={styles.panelDivider}/>
                        <AdminActionBtn
                            icon="megaphone-outline"
                            label="Gestionar publicidades"
                            subtitle="Banners y tiendas destacadas en el home"
                            onPress={() => router.push('/(admin)/offers' as any)}
                        />
                        <View style={styles.panelDivider}/>
                        <AdminActionBtn
                            icon="storefront-outline"
                            label="Gestionar tiendas"
                            subtitle="Ver, suspender y gestionar vendedores"
                            onPress={() => router.push('/(admin)/stores' as any)}
                        />
                        <View style={styles.panelDivider}/>
                        <AdminActionBtn
                            icon="people-outline"
                            label="Gestionar vendedores"
                            subtitle="Pausar, reactivar o degradar vendedores"
                            onPress={() => router.push('/(admin)/users' as any)}
                        />
                        <View style={styles.panelDivider}/>
                        <AdminActionBtn
                            icon="flag-outline"
                            label="Reportes"
                            subtitle="Revisa reportes de usuarios, productos y tiendas"
                            onPress={() => router.push('/(admin)/reports' as any)}
                            badge={pendingReportsCount > 0 ? pendingReportsCount : undefined}
                        />
                        <View style={styles.panelDivider}/>
                        <AdminActionBtn
                            icon="chatbubble-ellipses-outline"
                            label="Sugerencias"
                            subtitle="Mensajes y sugerencias de los usuarios"
                            onPress={() => router.push('/(admin)/suggestions' as any)}
                            badge={newSuggestionsCount > 0 ? newSuggestionsCount : undefined}
                        />
                    </View>

                    {/* Logout */}
                    <TouchableOpacity
                        style={styles.logoutBtn}
                        onPress={handleLogout}
                        activeOpacity={0.8}
                    >
                        <Ionicons name="log-out-outline" size={20} color="#E53935"/>
                        <Text style={styles.logoutText}>Cerrar sesión</Text>
                    </TouchableOpacity>
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {flex: 1, backgroundColor: Colors.background},

    header: {
        backgroundColor: ADMIN_BG,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 14,
    },
    homeBtn: {width: 38, height: 38, alignItems: 'center', justifyContent: 'center'},
    headerTitle: {flex: 1, color: Colors.white, fontSize: 17, fontWeight: '700', textAlign: 'center'},

    scroll: {padding: 16, gap: 14},

    avatarSection: {
        alignItems: 'center',
        paddingVertical: 34,
        paddingHorizontal: 24,
        gap: 8,
        borderRadius: 22,
        overflow: 'hidden',
        shadowColor: Colors.primaryDeep,
        shadowOffset: {width: 0, height: 6},
        shadowOpacity: 0.30,
        shadowRadius: 16,
        elevation: 8,
    },
    avatarRing: {
        padding: 3,
        borderRadius: 50,
        borderWidth: 3,
        borderColor: ADMIN_ACCENT,
        marginBottom: 6,
        position: 'relative',
    },
    avatar: {
        width: 82,
        height: 82,
        borderRadius: 41,
    },
    avatarPlaceholder: {
        width: 82,
        height: 82,
        borderRadius: 41,
        backgroundColor: 'rgba(255,255,255,0.15)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: {fontSize: 30, fontWeight: '800', color: Colors.white},
    avatarEditBadge: {
        position: 'absolute',
        bottom: -4,
        right: -4,
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: '#FFD54F',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 3,
        borderColor: ADMIN_BG,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
    },
    userName: {
        fontSize: Math.min(width * 0.05, 20),
        fontWeight: '800',
        color: Colors.white,
    },
    userEmail: {fontSize: 13, color: 'rgba(255,255,255,0.65)'},
    roleBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: 'rgba(240,172,0,0.12)',
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: 20,
        borderWidth: 1.5,
        borderColor: 'rgba(240,172,0,0.40)',
        marginTop: 4,
    },
    roleText: {fontSize: 11, fontWeight: '700', color: ADMIN_ACCENT},
    memberSince: {fontSize: 12, color: 'rgba(255,255,255,0.5)', fontStyle: 'italic', marginTop: 2},

    pausedBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: '#FCEBEB',
        borderRadius: 12,
        padding: 14,
        borderLeftWidth: 4,
        borderLeftColor: '#791F1F',
    },
    pausedText: {flex: 1, fontSize: 13, fontWeight: '600', color: '#791F1F', lineHeight: 18},

    statsRow: {
        flexDirection: 'row',
        backgroundColor: Colors.surface,
        borderRadius: 16,
        padding: 18,
        borderWidth: 1,
        borderColor: Colors.border,
        shadowColor: ADMIN_BG,
        shadowOffset: {width: 0, height: 1},
        shadowOpacity: 0.06,
        shadowRadius: 4,
        elevation: 2,
    },
    statItem: {flex: 1, alignItems: 'center', gap: 3},
    statValue: {fontSize: 22, fontWeight: '800', color: Colors.textPrimary},
    statLabel: {fontSize: 11, color: Colors.textSecondary, fontWeight: '500'},
    statDivider: {width: 1, backgroundColor: Colors.border},

    sectionTitle: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.textSecondary,
        textTransform: 'uppercase',
        letterSpacing: 0.6,
        marginLeft: 2,
    },

    tiendaCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Colors.border,
        padding: 16,
        gap: 14,
        shadowColor: ADMIN_BG,
        shadowOffset: {width: 0, height: 1},
        shadowOpacity: 0.06,
        shadowRadius: 4,
        elevation: 2,
    },
    tiendaIconWrap: {
        width: 50,
        height: 50,
        borderRadius: 14,
        backgroundColor: `${ADMIN_ACCENT}22`,
        borderWidth: 1.5,
        borderColor: ADMIN_ACCENT,
        alignItems: 'center',
        justifyContent: 'center',
    },
    tiendaContent: {flex: 1},
    tiendaLabel: {fontSize: 11, color: Colors.textSecondary, fontWeight: '600'},
    tiendaName: {fontSize: 16, fontWeight: '800', color: Colors.textPrimary, marginTop: 2},
    tiendaSub: {fontSize: 11, color: Colors.textSecondary, marginTop: 2},
    storeQuickActions: {
        flexDirection: 'row',
        backgroundColor: Colors.surface,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: Colors.border,
        overflow: 'hidden',
    },
    storeQuickBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 13,
    },
    storeQuickDivider: {width: 1, backgroundColor: Colors.border},
    storeQuickBtnText: {fontSize: 13, fontWeight: '600', color: Colors.textPrimary},

    adminPanel: {
        backgroundColor: Colors.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Colors.border,
        overflow: 'hidden',
        shadowColor: ADMIN_BG,
        shadowOffset: {width: 0, height: 1},
        shadowOpacity: 0.06,
        shadowRadius: 4,
        elevation: 2,
    },
    panelDivider: {height: 1, backgroundColor: Colors.divider, marginLeft: 80},

    adminBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        gap: 14,
    },
    adminBtnIcon: {
        width: 50,
        height: 50,
        borderRadius: 14,
        backgroundColor: `${ADMIN_ACCENT}22`,
        borderWidth: 1.5,
        borderColor: ADMIN_ACCENT,
        alignItems: 'center',
        justifyContent: 'center',
    },
    adminBtnContent: {flex: 1},
    adminBtnLabel: {fontSize: 15, fontWeight: '700', color: Colors.textPrimary},
    adminBtnSub: {fontSize: 12, color: Colors.textSecondary, marginTop: 2, lineHeight: 16},
    adminBtnBadge: {
        minWidth: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: '#E53935',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 6,
    },
    adminBtnBadgeText: {color: '#fff', fontSize: 12, fontWeight: '800'},

    logoutBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: Colors.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#FFCDD2',
        paddingVertical: 15,
        marginTop: 4,
    },
    logoutText: {fontSize: 15, fontWeight: '700', color: '#E53935'},

    // Personal edit modal
    modalOverlay: {flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end'},
    modalSheet: {
        backgroundColor: Colors.surface,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        paddingBottom: 36,
        gap: 14,
    },
    modalHandle: {
        width: 40, height: 4, borderRadius: 2,
        backgroundColor: Colors.border, alignSelf: 'center', marginBottom: 6,
    },
    modalTitle: {fontSize: 18, fontWeight: '800', color: Colors.textPrimary, textAlign: 'center'},
    avatarPicker: {alignSelf: 'center', position: 'relative'},
    avatarPickerImg: {width: 80, height: 80, borderRadius: 40, borderWidth: 3, borderColor: ADMIN_ACCENT},
    avatarPickerPlaceholder: {
        width: 80, height: 80, borderRadius: 40,
        backgroundColor: Colors.primaryMid, alignItems: 'center', justifyContent: 'center',
        borderWidth: 3, borderColor: ADMIN_ACCENT,
    },
    avatarPickerInitials: {fontSize: 28, fontWeight: '800', color: Colors.white},
    avatarPickerBadge: {
        position: 'absolute', bottom: 0, right: 0,
        width: 26, height: 26, borderRadius: 13,
        backgroundColor: ADMIN_ACCENT, alignItems: 'center', justifyContent: 'center',
        borderWidth: 2, borderColor: Colors.surface,
    },
    avatarPickerHint: {fontSize: 12, color: Colors.textSecondary, textAlign: 'center', marginTop: -6},
    removeAvatarBtn: {
        flexDirection: 'row', alignItems: 'center', gap: 4,
        alignSelf: 'center', paddingVertical: 4, paddingHorizontal: 10,
    },
    removeAvatarText: {fontSize: 12, color: Colors.error, fontWeight: '600'},
    inputLabel: {fontSize: 13, fontWeight: '600', color: Colors.textSecondary},
    inputField: {
        height: 50, backgroundColor: Colors.background, borderRadius: 12,
        borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: 14,
        fontSize: 15, color: Colors.textPrimary,
    },
    modalBtnRow: {flexDirection: 'row', gap: 12, marginTop: 4},
    modalCancelBtn: {
        flex: 1, height: 48, borderRadius: 12, borderWidth: 1.5,
        borderColor: Colors.border, alignItems: 'center', justifyContent: 'center',
    },
    modalCancelText: {fontSize: 15, fontWeight: '600', color: Colors.textSecondary},
    modalSaveBtn: {
        flex: 1, height: 48, borderRadius: 12,
        backgroundColor: ADMIN_ACCENT, alignItems: 'center', justifyContent: 'center',
    },
    modalSaveText: {fontSize: 15, fontWeight: '700', color: ADMIN_BG},
});
