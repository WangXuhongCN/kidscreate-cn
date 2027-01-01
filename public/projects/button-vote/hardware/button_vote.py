from signal import pause

from gpiozero import Button


QUESTION = "周末想去哪里？"
CHOICE_A = "公园"
CHOICE_B = "博物馆"

counts = {"a": 0, "b": 0}


def choice_name(choice):
    return CHOICE_A if choice == "a" else CHOICE_B


def show_counts():
    total = counts["a"] + counts["b"]
    print(f"{CHOICE_A}：{counts['a']} 票；{CHOICE_B}：{counts['b']} 票；总数：{total} 票")


def vote(choice):
    counts[choice] += 1
    print(f"已记录一票：{choice_name(choice)}")
    show_counts()


def vote_a():
    vote("a")


def vote_b():
    vote("b")


def reset_votes():
    counts["a"] = 0
    counts["b"] = 0
    print("票数已清零。")
    show_counts()


choice_a_button = Button(17, pull_up=True, bounce_time=0.05)
choice_b_button = Button(27, pull_up=True, bounce_time=0.05)
reset_button = Button(22, pull_up=True, bounce_time=0.05)

choice_a_button.when_pressed = vote_a
choice_b_button.when_pressed = vote_b
reset_button.when_pressed = reset_votes


if __name__ == "__main__":
    print(QUESTION)
    print("按选项键投票，按清零键重新开始，按 Ctrl+C 退出。")
    show_counts()
    try:
        pause()
    except KeyboardInterrupt:
        print("\n投票器已停止。")
    finally:
        choice_a_button.close()
        choice_b_button.close()
        reset_button.close()
