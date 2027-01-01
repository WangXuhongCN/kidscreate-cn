from time import sleep

from gpiozero import LED


MESSAGE = "SOS"
UNIT_SECONDS = 0.24

MORSE_CODE = {
    "A": ".-", "B": "-...", "C": "-.-.", "D": "-..", "E": ".",
    "F": "..-.", "G": "--.", "H": "....", "I": "..", "J": ".---",
    "K": "-.-", "L": ".-..", "M": "--", "N": "-.", "O": "---",
    "P": ".--.", "Q": "--.-", "R": ".-.", "S": "...", "T": "-",
    "U": "..-", "V": "...-", "W": ".--", "X": "-..-", "Y": "-.--",
    "Z": "--..", "0": "-----", "1": ".----", "2": "..---",
    "3": "...--", "4": "....-", "5": ".....", "6": "-....",
    "7": "--...", "8": "---..", "9": "----.",
}

led = LED(17)


def flash(seconds):
    led.on()
    sleep(seconds)
    led.off()


def dot():
    flash(UNIT_SECONDS)


def dash():
    flash(UNIT_SECONDS * 3)


def send_letter(letter):
    symbols = MORSE_CODE[letter]
    for index, symbol in enumerate(symbols):
        if symbol == ".":
            dot()
        else:
            dash()
        if index < len(symbols) - 1:
            sleep(UNIT_SECONDS)
    sleep(UNIT_SECONDS * 3)


def send_message(message):
    normalized = message.strip().upper()
    if not normalized:
        raise ValueError("请输入英文或数字信号。")

    unsupported = [character for character in normalized if character not in MORSE_CODE]
    if unsupported:
        raise ValueError(f"暂时没有这些字符的电码：{''.join(unsupported)}")

    print("发送：", normalized)
    print("电码：", " / ".join(MORSE_CODE[letter] for letter in normalized))
    for letter in normalized:
        send_letter(letter)


if __name__ == "__main__":
    try:
        while True:
            send_message(MESSAGE)
            sleep(3)
    except KeyboardInterrupt:
        print("\n已停止发送。")
    finally:
        led.off()
        led.close()
