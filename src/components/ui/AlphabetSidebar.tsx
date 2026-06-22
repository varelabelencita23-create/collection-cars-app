import React, { useState } from 'react';
import {
    View,
    TouchableOpacity,
    Text,
    StyleSheet,
} from 'react-native';

const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

interface Props {
    onLetterPress: (letter: string) => void;
}

export default function AlphabetSidebar({
                                            onLetterPress,
                                        }: Props) {
    const [activeLetter, setActiveLetter] = useState('');

    const handlePress = (letter: string) => {
        setActiveLetter(letter);

        onLetterPress(letter);

        setTimeout(() => {
            setActiveLetter('');
        }, 300);
    };

    return (
        <View style={styles.container}>
            {letters.map(letter => (
                <TouchableOpacity
                    key={letter}
                    onPress={() => handlePress(letter)}
                    style={[
                        styles.button,
                        activeLetter === letter &&
                        styles.buttonActive,
                    ]}
                    activeOpacity={0.7}
                >
                    <Text
                        style={[
                            styles.letter,
                            activeLetter === letter &&
                            styles.letterActive,
                        ]}
                    >
                        {letter}
                    </Text>
                </TouchableOpacity>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        right: 8,
        top: 140,
        bottom: 25,

        width: 28,

        backgroundColor: 'rgba(255,255,255,0.92)',

        borderRadius: 18,

        justifyContent: 'center',
        alignItems: 'center',

        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.12,
        shadowRadius: 8,

        elevation: 5,

        zIndex: 999,
    },

    button: {
        width: 22,
        height: 18,

        borderRadius: 9,

        alignItems: 'center',
        justifyContent: 'center',
    },

    buttonActive: {
        backgroundColor: '#2B2B2B',
    },

    letter: {
        fontSize: 9,
        fontWeight: '700',
        color: '#777',
    },

    letterActive: {
        color: '#FFF',
    },
});