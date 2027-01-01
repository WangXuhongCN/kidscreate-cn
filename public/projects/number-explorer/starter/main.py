import random

largest_number = 5
secret_number = random.randint(1, largest_number)

# 小修改任务：改变最大数字，或把 range 里的 4 改成 5，多给一次机会。
for turn in range(1, 4):
    guess = int(input("第 " + str(turn) + " 次：猜一个 1 到 " + str(largest_number) + " 的整数："))
    if guess == secret_number:
        print("猜对了，你找到了秘密数字！")
        break
    elif guess < secret_number:
        print("再大一点。")
    else:
        print("再小一点。")

if guess != secret_number:
    print("机会用完了，秘密数字是 " + str(secret_number) + "。")
