import random

largest_number = 8
secret_number = random.randint(1, largest_number)

for turn in range(1, 5):
    guess = int(input("第 " + str(turn) + " 次寻找：猜一个 1 到 " + str(largest_number) + " 的星光数字："))
    if guess == secret_number:
        print("星光亮起来了，你找到了秘密数字！")
        break
    elif guess < secret_number:
        print("再往星空高处找一找。")
    else:
        print("再往山谷低处找一找。")

if guess != secret_number:
    print("四次寻找结束了，星光数字是 " + str(secret_number) + "。")
