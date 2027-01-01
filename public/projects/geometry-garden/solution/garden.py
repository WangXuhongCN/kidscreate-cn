import turtle


PETAL_COUNT = 8
PETAL_SIZE = 42
FLOWER_SPACING = 160


def draw_flower():
    angle = 360 / PETAL_COUNT
    for _ in range(PETAL_COUNT):
        turtle.circle(PETAL_SIZE, 60)
        turtle.left(120)
        turtle.circle(PETAL_SIZE, 60)
        turtle.left(120)
        turtle.left(angle)
    turtle.dot(18, "#ffd166")


def main():
    turtle.setup(width=720, height=480)
    turtle.title("我的八瓣几何花园")
    turtle.bgcolor("#fff8e7")
    turtle.speed(0)
    turtle.pensize(3)
    turtle.pencolor("#8353a4")

    for x in (-FLOWER_SPACING, 0, FLOWER_SPACING):
        turtle.penup()
        turtle.goto(x, 0)
        turtle.setheading(0)
        turtle.pendown()
        draw_flower()

    turtle.done()


if __name__ == "__main__":
    main()
