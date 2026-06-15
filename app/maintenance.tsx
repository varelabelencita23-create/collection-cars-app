import { View, Text } from 'react-native';

export default function MaintenanceScreen() {
    return (
        <View
            style={{
                flex: 1,
                justifyContent: 'center',
                alignItems: 'center',
                padding: 30,
                backgroundColor: '#111827',
            }}
        >
            <Text
                style={{
                    color: 'white',
                    fontSize: 28,
                    fontWeight: 'bold',
                    textAlign: 'center',
                }}
            >
                🚧 Estamos en mantenimiento
            </Text>

            <Text
                style={{
                    color: '#BDBDBD',
                    fontSize: 16,
                    textAlign: 'center',
                    marginTop: 15,
                }}
            >
                Estamos realizando mejoras.
                {'\n'}
                Volvé en unos minutos.
            </Text>
        </View>
    );
}