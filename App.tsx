import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, ActivityIndicator } from 'react-native';
import axios from 'axios';

export default function App() {
  const [mensaje, setMensaje] = useState('Conectando con el servidor...');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Ya puse tu IP: 192.168.3.8
    const IP_LOCAL = "http://10.8.73"; 

    axios.get(IP_LOCAL)
      .then(res => {
        setMensaje(res.data.message);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setMensaje('❌ Error: No se pudo conectar con el Backend');
        setLoading(false);
      });
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Estado de la Conexión:</Text>
      
      {loading ? (
        <ActivityIndicator size="large" color="#FF0000" />
      ) : (
        <Text style={styles.status}>{mensaje}</Text>
      )}

      <Text style={styles.footer}>Collection Cars App v1.0</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#333'
  },
  status: {
    fontSize: 18,
    color: '#008000',
    textAlign: 'center',
    fontWeight: '600'
  },
  footer: {
    position: 'absolute',
    bottom: 40,
    color: '#888',
    fontSize: 12
  }
});