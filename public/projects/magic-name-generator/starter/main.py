# 小修改任务：换掉列表里的词，再把两个 [0] 中的一个改成 [1] 或 [2]。
prefixes = ["月光", "星星", "彩虹"]
titles = ["探险家", "守护者", "发明家"]

your_name = input("你叫什么名字？")
favorite_thing = input("你最喜欢什么？")

magic_name = prefixes[0] + favorite_thing + titles[0]
print("你好，" + your_name + "！")
print("你的魔法名字是：" + magic_name)
print("这个名字有 " + str(len(magic_name)) + " 个字符。")
