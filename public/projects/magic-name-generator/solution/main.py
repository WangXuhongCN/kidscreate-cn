prefixes = ["星尘", "海风", "花火"]
titles = ["旅人", "魔法师", "故事家"]

your_name = input("探险者，怎么称呼你？")
favorite_thing = input("你想把什么装进魔法背包？")

magic_name = prefixes[1] + favorite_thing + titles[2]
print("欢迎来到名字山谷，" + your_name + "！")
print("你的新名字是：" + magic_name)
print("这个名字有 " + str(len(magic_name)) + " 个字符，故事开始了！")
